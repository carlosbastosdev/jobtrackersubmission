using FluentValidation;

namespace JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob;

internal sealed class CreateJobCommandValidator : AbstractValidator<CreateJobCommand>
{
    public CreateJobCommandValidator()
    {
        RuleFor(x => x.OrganizationId).NotEmpty();
        RuleFor(x => x.CustomerId).NotEmpty();
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).MaximumLength(2000);
        RuleFor(x => x.Street).NotEmpty().MaximumLength(200);
        RuleFor(x => x.City).NotEmpty().MaximumLength(100);
        RuleFor(x => x.State).NotEmpty().MaximumLength(2);
        RuleFor(x => x.ZipCode).NotEmpty().Matches(@"^\d{5}(-\d{4})?$").WithMessage("ZIP code must look like '12345' or '12345-6789'.");

        RuleFor(x => x.ScheduledDate)
            .Must(date => date is null || date > DateTimeOffset.UtcNow)
            .WithMessage("Scheduled date cannot be in the past.");

        RuleFor(x => x.AssigneeId)
            .NotEmpty()
            .When(x => x.ScheduledDate is not null)
            .WithMessage("An assignee is required when a schedule date is provided.");
    }
}
