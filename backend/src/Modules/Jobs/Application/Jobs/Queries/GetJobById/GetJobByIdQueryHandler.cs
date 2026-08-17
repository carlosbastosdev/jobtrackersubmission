using JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.GetJobById;

internal sealed class GetJobByIdQueryHandler(IJobRepository jobRepository) : IRequestHandler<GetJobByIdQuery, Result<JobResponse>>
{
    public async Task<Result<JobResponse>> Handle(GetJobByIdQuery request, CancellationToken cancellationToken)
    {
        var job = await jobRepository.GetByIdAsync(request.OrganizationId, request.JobId, cancellationToken);

        return job is null
            ? Result.Failure<JobResponse>(Error.NotFound("Job.NotFound", $"Job '{request.JobId}' was not found."))
            : Result.Success(job.ToResponse());
    }
}
