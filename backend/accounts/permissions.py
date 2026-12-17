from rest_framework.permissions import BasePermission


class IsJSONRequest(BasePermission):
    """CSRF defence for cookie-based endpoints.

    HTML forms cannot send application/json, and a cross-origin script needs a
    CORS preflight to do so, which this API does not allow.
    """

    message = "Content-Type must be application/json."

    def has_permission(self, request, view):
        return request.content_type.split(";")[0].strip() == "application/json"
