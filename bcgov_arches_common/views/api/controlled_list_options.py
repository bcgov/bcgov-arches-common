# TODO: Remove this module when upgrading to Arches 8.2.
# arches-controlled-lists has been superseded by Arches core in 8.2, which
# includes 'guide' and 'note_values' in its ListItem.build_select_option()
# output natively. This view temporarily extends ListOptionsView to add those
# fields for ReferenceCheckboxWidget. Once Arches 8.2 is adopted, delete this
# file and remove the 'controlled_list_options' override in urls.py.

from django.db.models import Prefetch

from arches.app.utils.response import JSONResponse
from arches_controlled_lists.models import ListItem, ListItemValue, NodeProxy
from arches_controlled_lists.views import ListOptionsView


def _build_extended_select_option(item: ListItem) -> dict:
    """
    Re-implements ListItem.build_select_option() with two additional fields:
      - 'guide': the ListItem.guide boolean flag
      - 'note_values': note-category ListItemValues (used by ReferenceCheckboxWidget
        to display a note such as 'definition' instead of the prefLabel when
        labelValueType is configured)

    TODO: Remove when Arches 8.2 is adopted — ListItem.build_select_option()
    will include 'guide' and 'note_values' natively.

    Note: 'note_values' are only prefetched on the initial queryset via the
    'list_item_notes' to_attr. Children fetched recursively via
    item.children.all() will trigger additional queries for their notes.
    """
    labels = getattr(item, "list_item_labels", item.list_item_values.labels())
    best_label = ListItem.find_best_label_from_set(labels)
    notes = getattr(item, "list_item_notes", [])
    return {
        "list_item_id": str(item.id),
        "uri": item.uri,
        "list_item_values": [label.serialize() for label in labels],
        "display_value": best_label,
        "sortorder": item.sortorder,
        "guide": item.guide,
        "note_values": [note.serialize() for note in notes],
        "children": [
            _build_extended_select_option(child) for child in item.children.all()
        ],
    }


class ExtendedListOptionsView(ListOptionsView):
    """
    TODO: Remove this view when upgrading to Arches 8.2 and revert the
    'controlled_list_options' URL registration in bcgov_arches_common/urls.py
    to point directly to the Arches core view.

    Extends arches-controlled-lists ListOptionsView to include 'guide' and
    'note_values' in each serialized list item. These fields are required by
    ReferenceCheckboxWidget for guide-item section rendering and the
    labelValueType feature (displaying a note value instead of the prefLabel).
    """

    def get(self, request):
        node_alias = request.GET.get("node_alias")
        graph_slug = request.GET.get("graph_slug")

        controlled_list_id = (
            NodeProxy.objects.filter(
                alias=node_alias, graph__slug=graph_slug, source_identifier=None
            )
            .with_controlled_lists()
            .values("controlled_list_id")[:1]
        )

        list_items = (
            ListItem.objects.filter(list_id=controlled_list_id)
            .with_list_item_labels()
            .prefetch_related(
                # TODO: Remove this Prefetch when Arches 8.2 is adopted.
                Prefetch(
                    "list_item_values",
                    queryset=ListItemValue.objects.filter(valuetype__category="note"),
                    to_attr="list_item_notes",
                )
            )
        )
        serialized = [
            _build_extended_select_option(item)
            for item in list_items
            if item.parent_id is None
        ]
        return JSONResponse(serialized)
