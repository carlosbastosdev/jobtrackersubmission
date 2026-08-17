using JobTracker.Modules.Jobs.Domain.Exceptions;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.SharedKernel.Persistence;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Commands.CompleteJob;

/// <summary>
/// Part 3.2(2) — loads the aggregate, delegates the state-transition
/// invariant check entirely to `Job.Complete` (the aggregate is the
/// Information Expert on when it's legal to complete itself), then
/// persists. `Job.Complete` raises `JobCompletedDomainEvent`, which the
/// outbox interceptor turns into a `JobCompletedIntegrationEvent` during
/// `SaveChangesAsync` (Part 3.4).
/// </summary>
internal sealed class CompleteJobCommandHandler(IJobRepository jobRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CompleteJobCommand, Result<Unit>>
{
    public async Task<Result<Unit>> Handle(CompleteJobCommand request, CancellationToken cancellationToken)
    {
        var job = await jobRepository.GetByIdAsync(request.OrganizationId, request.JobId, cancellationToken);
        if (job is null)
        {
            return Result.Failure<Unit>(Error.NotFound("Job.NotFound", $"Job '{request.JobId}' was not found."));
        }

        try
        {
            job.Complete(request.SignatureUrl);
        }
        catch (InvalidJobOperationException ex)
        {
            return Result.Failure<Unit>(Error.Conflict("Job.InvalidTransition", ex.Message));
        }
        catch (ArgumentException ex)
        {
            return Result.Failure<Unit>(Error.Validation("Job.InvalidInput", ex.Message));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success(Unit.Value);
    }
}
