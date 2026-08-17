using JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.GetJobById;

public sealed record GetJobByIdQuery(Guid OrganizationId, Guid JobId) : IRequest<Result<JobResponse>>;
