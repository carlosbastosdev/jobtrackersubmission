using FluentValidation;

namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;

internal sealed class SearchJobsQueryValidator : AbstractValidator<SearchJobsQuery>
{
    public SearchJobsQueryValidator()
    {
        RuleFor(x => x.OrganizationId).NotEmpty();
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
        RuleFor(x => x.DateTo)
            .GreaterThanOrEqualTo(x => x.DateFrom!.Value)
            .When(x => x.DateFrom is not null && x.DateTo is not null)
            .WithMessage("DateTo must be on or after DateFrom.");
    }
}
