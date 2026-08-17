using Hangfire;
using Hangfire.PostgreSql;
using JobTracker.Api.Endpoints;
using JobTracker.Modules.Billing.DependencyInjection;
using JobTracker.Modules.Jobs.Application.DependencyInjection;
using JobTracker.Modules.Jobs.Infrastructure.DependencyInjection;
using JobTracker.Modules.Jobs.Infrastructure.Outbox;
using JobTracker.Modules.Jobs.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

const string CorsPolicyName = "Frontend";

// ---- Modular Monolith composition root -----------------------------------
// Each module exposes one `Add<Module><Layer>` extension; Program.cs is the
// only place that knows about all of them (Part 3, Part 6.1 diagram).
builder.Services.AddJobsApplication();
builder.Services.AddJobsInfrastructure(builder.Configuration);
builder.Services.AddBillingModule();

var connectionString = builder.Configuration.GetConnectionString("JobTracker")
    ?? throw new InvalidOperationException("Missing 'ConnectionStrings:JobTracker'.");

builder.Services.AddHangfire(config => config
    .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
    .UseSimpleAssemblyNameTypeSerializer()
    .UseRecommendedSerializerSettings()
    .UsePostgreSqlStorage(options => options.UseNpgsqlConnection(connectionString)));
builder.Services.AddHangfireServer();

builder.Services.AddOpenApi();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddPolicy(CorsPolicyName, policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseHangfireDashboard("/hangfire");

    // Dev convenience only: apply migrations and seed demo data on boot.
    // A real deployment runs migrations as an explicit release step, not
    // implicitly on app startup.
    using var scope = app.Services.CreateScope();
    var dbContext = scope.ServiceProvider.GetRequiredService<JobsDbContext>();
    await JobsDbSeeder.SeedAsync(dbContext);
}

app.UseHttpsRedirection();
app.UseCors(CorsPolicyName);

app.MapJobsEndpoints();

// Part 3.4(1) — poll the outbox every minute and dispatch to Billing (and
// any other module that registers an `IIntegrationEventHandler<T>`).
// Hangfire's standard cron parser (Cronos) is minute-granularity; a
// lower-latency dispatch would use `RecurringJob`'s `TimeZone`+seconds
// overload or a plain `BackgroundService` polling loop instead.
RecurringJob.AddOrUpdate<OutboxDispatcher>(
    "dispatch-outbox-messages",
    dispatcher => dispatcher.DispatchPendingMessagesAsync(CancellationToken.None),
    Cron.Minutely);

app.Run();

// Exposed for WebApplicationFactory-based integration tests.
public partial class Program;
