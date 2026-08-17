namespace JobTracker.Api.Common;

/// <summary>
/// Minimal multi-tenancy resolution: every request must carry
/// `X-Organization-Id`. A production system would derive this from the
/// authenticated principal's claims instead of trusting a client-supplied
/// header — see README "Assumptions" (auth is explicitly out of scope for
/// this assessment).
/// </summary>
public static class TenantResolution
{
    public const string HeaderName = "X-Organization-Id";

    public static bool TryGetOrganizationId(HttpContext httpContext, out Guid organizationId, out IResult problem)
    {
        var headerValue = httpContext.Request.Headers[HeaderName].ToString();

        if (!Guid.TryParse(headerValue, out organizationId))
        {
            problem = Results.BadRequest(new { code = "Tenant.Missing", message = $"Missing or invalid '{HeaderName}' header." });
            return false;
        }

        problem = Results.Ok();
        return true;
    }
}
