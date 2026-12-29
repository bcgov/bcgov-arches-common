from django.conf import settings
from django.conf.urls.static import static
from django.conf.urls.i18n import i18n_patterns
from django.urls import include, path
from bcgov_arches_common.views.api.concept import ConceptsForNode
from bcgov_arches_common.views.api import user as api_user, map
from bcgov_arches_common.views import auth
from bcgov_arches_common.views.api.map import (
    MapDataAPI,
)
from bcgov_arches_common.views.api.edit_log import ResourceEditLogView

uuid_regex = settings.UUID_REGEX
from bcgov_arches_common.views.api.pmbc import PMBCParcelByPidView, PMBCParcelByPinView
from bcgov_arches_common.views.api.reference_number import ReferenceNumberView
from bcgov_arches_common.views.api.bc_geocoder import BCGeocoderView

# TODO: Remove this import when upgrading to Arches 8.2. See controlled_list_options.py.
from bcgov_arches_common.views.api.controlled_list_options import (
    ExtendedListOptionsView,
)

urlpatterns = [
    path(
        "api/concepts_for_node/<slug:graph_slug>/<slug:node_alias>",
        ConceptsForNode.as_view(),
        name="concepts_for_node",
    ),
    # TODO: Remove this URL registration when upgrading to Arches 8.2.
    # This overrides arches-controlled-lists' controlled_list_options view to
    # add 'guide' and 'note_values' fields required by ReferenceCheckboxWidget.
    # For this override to take effect, bcgov_arches_common URLs must be
    # included BEFORE arches_controlled_lists URLs in the host app's urls.py.
    path(
        "api/controlled_list_options",
        ExtendedListOptionsView.as_view(),
        name="controlled_list_options",
    ),
    path("api/user/", api_user.UserView.as_view(), name="api_user"),
    path("api/map-data", map.MapDataAPI.as_view(), name="api-map-data"),
    # OAuth views
    # Redirect the admin login page to use OAuth
    path(
        r"admin/login/",
        auth.login,
        name="admin_login",
    ),
    path(r"auth/", auth.login, name="auth_login"),
    path(r"auth/eoauth_cb", auth.auth_callback, name="auth_callback"),
    path(r"auth/logout/", auth.logout, name="auth_logout"),
    path(
        r"unauthorized/",
        auth.UnauthorizedView.as_view(),
        name="unauthorized",
    ),
    # Map Libre stuff from Rascolls
    path("api/map-data", MapDataAPI.as_view(), name="api-map-data"),
    path(
        "api/edit-log/<str:resource_id>",
        ResourceEditLogView.as_view(),
        name="api-resource-edit-log",
    ),
    path(
        "api/pmbc-parcel/pid/<slug:pid>",
        PMBCParcelByPidView.as_view(),
        name="pmbc-parcel-by-pid",
    ),
    path(
        "api/pmbc-parcel/pin/<slug:pin>",
        PMBCParcelByPinView.as_view(),
        name="pmbc-parcel-by-pin",
    ),
    path(
        "api/reference-number/<str:nodeid>",
        ReferenceNumberView.as_view(),
        name="get_next_reference_number",
    ),
    path("api/bc-geocoder", BCGeocoderView.as_view(), name="bc-geocoder"),
]

# Adds URL pattern to serve media files during development
# urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Only handle i18n routing in active project. This will still handle the routes provided by Arches core and Arches applications,
# but handling i18n routes in multiple places causes application errors.
if settings.ROOT_URLCONF == __name__:
    if settings.SHOW_LANGUAGE_SWITCH is True:
        urlpatterns = i18n_patterns(*urlpatterns)

    urlpatterns.append(path("i18n/", include("django.conf.urls.i18n")))
