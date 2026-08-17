# syntax=docker/dockerfile:1
#
# Not build-verified in the development sandbox this repo was authored in
# (NuGet was network-blocked there — see root README "Sandbox constraints").
# Written to standard multi-stage ASP.NET Core conventions and exercised by
# GitHub Actions CI (backend-ci job), which does have NuGet access.

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy csproj files first (by explicit path, not a wildcard COPY of the
# whole tree) so `dotnet restore` is cached across builds unless a project
# file itself changes.
COPY JobTracker.slnx ./
COPY src/Api/JobTracker.Api.csproj src/Api/
COPY src/Modules/Jobs/Domain/JobTracker.Modules.Jobs.Domain.csproj src/Modules/Jobs/Domain/
COPY src/Modules/Jobs/Application/JobTracker.Modules.Jobs.Application.csproj src/Modules/Jobs/Application/
COPY src/Modules/Jobs/Infrastructure/JobTracker.Modules.Jobs.Infrastructure.csproj src/Modules/Jobs/Infrastructure/
COPY src/Modules/Jobs/IntegrationEvents/JobTracker.Modules.Jobs.IntegrationEvents.csproj src/Modules/Jobs/IntegrationEvents/
COPY src/Modules/Billing/JobTracker.Modules.Billing.csproj src/Modules/Billing/
COPY src/SharedKernel/JobTracker.SharedKernel.csproj src/SharedKernel/

RUN dotnet restore src/Api/JobTracker.Api.csproj

COPY src/ src/
RUN dotnet publish src/Api/JobTracker.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
RUN useradd --uid 1001 --user-group appuser
COPY --from=build --chown=appuser:appuser /app .
USER appuser

EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "JobTracker.Api.dll"]
