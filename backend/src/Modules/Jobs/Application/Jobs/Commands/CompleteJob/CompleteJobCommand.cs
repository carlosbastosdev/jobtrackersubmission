using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Commands.CompleteJob;

/// <summary>Returns <c>Result&lt;Unit&gt;</c> per spec — `Unit` (MediatR's void-equivalent) is required because C# generics need a type argument even for "no value".</summary>
public sealed record CompleteJobCommand(Guid OrganizationId, Guid JobId, string SignatureUrl) : IRequest<Result<Unit>>;
