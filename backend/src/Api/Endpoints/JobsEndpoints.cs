using JobTracker.Api.Common;
using JobTracker.Modules.Jobs.Application.Jobs.Commands.CompleteJob;
using JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob;
using JobTracker.Modules.Jobs.Application.Jobs.Queries.GetJobById;
using JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;
using JobTracker.Modules.Jobs.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace JobTracker.Api.Endpoints;

public static class JobsEndpoints
{
    public static IEndpointRouteBuilder MapJobsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/jobs").WithTags("Jobs");

        group.MapGet("/", SearchJobsAsync).WithName("SearchJobs");
        group.MapGet("/{jobId:guid}", GetJobAsync).WithName("GetJob");
        group.MapPost("/", CreateJobAsync).WithName("CreateJob");
        group.MapPost("/{jobId:guid}/complete", CompleteJobAsync).WithName("CompleteJob");

        return app;
    }

    private static async Task<IResult> SearchJobsAsync(
        HttpContext httpContext,
        ISender sender,
        [FromQuery] string? search,
        [FromQuery(Name = "status")] string[]? status,
        [FromQuery] DateTimeOffset? dateFrom,
        [FromQuery] DateTimeOffset? dateTo,
        [FromQuery] Guid? assigneeId,
        [FromQuery] string? cursor,
        [FromQuery] int pageSize,
        CancellationToken cancellationToken)
    {
        if (!TenantResolution.TryGetOrganizationId(httpContext, out var organizationId, out var problem))
        {
            return problem;
        }

        var statuses = status?
            .Select(s => Enum.TryParse<JobStatus>(s, ignoreCase: true, out var parsed) ? parsed : (JobStatus?)null)
            .Where(s => s is not null)
            .Select(s => s!.Value)
            .ToList();

        var query = new SearchJobsQuery(
            organizationId,
            search,
            statuses,
            dateFrom,
            dateTo,
            assigneeId,
            cursor,
            pageSize <= 0 ? 20 : pageSize);

        var result = await sender.Send(query, cancellationToken);
        return result.ToHttpResult();
    }

    private static async Task<IResult> GetJobAsync(HttpContext httpContext, ISender sender, Guid jobId, CancellationToken cancellationToken)
    {
        if (!TenantResolution.TryGetOrganizationId(httpContext, out var organizationId, out var problem))
        {
            return problem;
        }

        var result = await sender.Send(new GetJobByIdQuery(organizationId, jobId), cancellationToken);
        return result.ToHttpResult();
    }

    private static async Task<IResult> CreateJobAsync(HttpContext httpContext, ISender sender, CreateJobRequest request, CancellationToken cancellationToken)
    {
        if (!TenantResolution.TryGetOrganizationId(httpContext, out var organizationId, out var problem))
        {
            return problem;
        }

        var command = new CreateJobCommand(
            organizationId,
            request.Title,
            request.Description ?? string.Empty,
            request.Street,
            request.City,
            request.State,
            request.ZipCode,
            request.CustomerId,
            request.ScheduledDate,
            request.AssigneeId);

        var result = await sender.Send(command, cancellationToken);
        return result.ToCreatedHttpResult(jobId => $"/api/v1/jobs/{jobId}");
    }

    private static async Task<IResult> CompleteJobAsync(
        HttpContext httpContext,
        ISender sender,
        Guid jobId,
        CompleteJobRequest request,
        CancellationToken cancellationToken)
    {
        if (!TenantResolution.TryGetOrganizationId(httpContext, out var organizationId, out var problem))
        {
            return problem;
        }

        var command = new CompleteJobCommand(organizationId, jobId, request.SignatureUrl);
        var result = await sender.Send(command, cancellationToken);
        return result.ToHttpResult();
    }
}

public sealed record CreateJobRequest(
    string Title,
    string? Description,
    string Street,
    string City,
    string State,
    string ZipCode,
    Guid CustomerId,
    DateTimeOffset? ScheduledDate,
    Guid? AssigneeId);

public sealed record CompleteJobRequest(string SignatureUrl);
