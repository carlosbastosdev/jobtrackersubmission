using FluentValidation;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Common.Behaviors;

/// <summary>
/// Part 3.2 — runs every registered <see cref="IValidator{T}"/> for the
/// current request before the handler executes (GoF Strategy: each
/// command/query picks its own validation "strategy" by registering a
/// validator; this behavior doesn't know or care what the rules are). On
/// failure, short-circuits with a `Result`/`Result&lt;T&gt;` failure instead
/// of throwing — validation errors are an expected, modeled outcome, not
/// an exception.
/// </summary>
public sealed class ValidationBehavior<TRequest, TResponse>(IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        if (!validators.Any())
        {
            return await next();
        }

        var context = new ValidationContext<TRequest>(request);
        var validationResults = await Task.WhenAll(validators.Select(v => v.ValidateAsync(context, cancellationToken)));
        var failures = validationResults.SelectMany(r => r.Errors).Where(f => f is not null).ToList();

        if (failures.Count == 0)
        {
            return await next();
        }

        var error = Error.Validation("Validation.Failed", string.Join(" | ", failures.Select(f => f.ErrorMessage)));
        return BuildFailureResponse(error);
    }

    /// <summary>
    /// Every handler in this codebase returns `Result` or `Result&lt;T&gt;`
    /// (Part 3.2.1's "Returns Result&lt;Guid&gt;", not exceptions), so this
    /// behavior can construct the right failure shape generically without
    /// each handler needing its own validation short-circuit logic.
    /// </summary>
    private static TResponse BuildFailureResponse(Error error)
    {
        if (typeof(TResponse) == typeof(Result))
        {
            return (TResponse)(object)Result.Failure(error);
        }

        if (typeof(TResponse).IsGenericType && typeof(TResponse).GetGenericTypeDefinition() == typeof(Result<>))
        {
            var failureMethod = typeof(Result)
                .GetMethod(nameof(Result.Failure), 1, [typeof(Error)])!
                .MakeGenericMethod(typeof(TResponse).GetGenericArguments());
            return (TResponse)failureMethod.Invoke(null, [error])!;
        }

        throw new InvalidOperationException(
            $"{nameof(ValidationBehavior<,>)} only supports handlers returning Result or Result<T>; got {typeof(TResponse)}.");
    }
}
