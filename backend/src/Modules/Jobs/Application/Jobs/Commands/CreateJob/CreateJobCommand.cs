using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob;

public sealed record CreateJobCommand(
    Guid OrganizationId,
    string Title,
    string Description,
    string Street,
    string City,
    string State,
    string ZipCode,
    Guid CustomerId,
    DateTimeOffset? ScheduledDate,
    Guid? AssigneeId) : IRequest<Result<Guid>>;
