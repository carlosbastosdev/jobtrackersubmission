using FluentValidation;

namespace JobTracker.Modules.Jobs.Application.Jobs.Commands.CompleteJob;

internal sealed class CompleteJobCommandValidator : AbstractValidator<CompleteJobCommand>
{
    public CompleteJobCommandValidator()
    {
        RuleFor(x => x.OrganizationId).NotEmpty();
        RuleFor(x => x.JobId).NotEmpty();
        RuleFor(x => x.SignatureUrl)
            .NotEmpty()
            .Must(value => Uri.TryCreate(value, UriKind.Absolute, out _))
            .WithMessage("SignatureUrl must be an absolute URL.");
    }
}
