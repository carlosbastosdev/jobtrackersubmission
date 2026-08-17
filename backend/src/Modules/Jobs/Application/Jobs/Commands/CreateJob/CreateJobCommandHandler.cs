using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Exceptions;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.Modules.Jobs.Domain.ValueObjects;
using JobTracker.SharedKernel.Persistence;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob;

/// <summary>
/// Part 3.2(1). FluentValidation already ran in <c>ValidationBehavior</c>
/// before this handler is invoked, so the try/catch here only guards
/// against domain-level invariants that aren't expressible as input
/// validation (e.g. `Address.Create`'s own guard clauses).
/// </summary>
internal sealed class CreateJobCommandHandler(IJobRepository jobRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateJobCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(CreateJobCommand request, CancellationToken cancellationToken)
    {
        try
        {
            var address = Address.Create(request.Street, request.City, request.State, request.ZipCode);

            var job = Job.Create(
                request.Title,
                request.Description,
                address,
                request.CustomerId,
                request.OrganizationId,
                request.ScheduledDate,
                request.AssigneeId);

            await jobRepository.AddAsync(job, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Success(job.Id);
        }
        catch (ArgumentException ex)
        {
            return Result.Failure<Guid>(Error.Validation("Job.InvalidInput", ex.Message));
        }
        catch (InvalidJobOperationException ex)
        {
            return Result.Failure<Guid>(Error.Conflict("Job.InvalidOperation", ex.Message));
        }
    }
}
