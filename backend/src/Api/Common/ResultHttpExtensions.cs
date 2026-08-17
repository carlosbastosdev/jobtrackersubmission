using JobTracker.SharedKernel.Results;

namespace JobTracker.Api.Common;

/// <summary>Maps the Application layer's `Result`/`Result&lt;T&gt;` to the right HTTP response — the only place in this codebase that translates a domain-level outcome into a status code.</summary>
public static class ResultHttpExtensions
{
    public static IResult ToHttpResult<T>(this Result<T> result) =>
        result.IsSuccess ? Results.Ok(result.Value) : MapError(result.Error);

    public static IResult ToCreatedHttpResult<T>(this Result<T> result, Func<T, string> locationFactory) =>
        result.IsSuccess ? Results.Created(locationFactory(result.Value), result.Value) : MapError(result.Error);

    public static IResult ToHttpResult(this Result result) =>
        result.IsSuccess ? Results.NoContent() : MapError(result.Error);

    private static IResult MapError(Error error)
    {
        var problem = new ProblemPayload(error.Code, error.Message);

        return error.Type switch
        {
            ErrorType.NotFound => Results.NotFound(problem),
            ErrorType.Conflict => Results.Conflict(problem),
            ErrorType.Validation => Results.BadRequest(problem),
            _ => Results.BadRequest(problem),
        };
    }

    private sealed record ProblemPayload(string Code, string Message);
}
