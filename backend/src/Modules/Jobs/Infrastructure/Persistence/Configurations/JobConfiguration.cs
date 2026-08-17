using JobTracker.Modules.Jobs.Domain.Aggregates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace JobTracker.Modules.Jobs.Infrastructure.Persistence.Configurations;

/// <summary>Part 3.3(3) — owned `Address`, string-backed `Status` enum, explicit indexes matching Part 4.1's schema.</summary>
internal sealed class JobConfiguration : IEntityTypeConfiguration<Job>
{
    public void Configure(EntityTypeBuilder<Job> builder)
    {
        builder.ToTable("jobs");
        builder.HasKey(j => j.Id);
        builder.Property(j => j.Id).ValueGeneratedNever();

        // AggregateRoot<T>.DomainEvents is in-memory only — never persisted.
        builder.Ignore(j => j.DomainEvents);

        builder.Property(j => j.Title).IsRequired().HasMaxLength(200);
        builder.Property(j => j.Description).IsRequired().HasMaxLength(2000);

        builder.Property(j => j.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(j => j.OrganizationId).IsRequired();
        builder.Property(j => j.CustomerId).IsRequired();
        builder.Property(j => j.SignatureUrl).HasMaxLength(2048);

        builder.OwnsOne(j => j.Address, address =>
        {
            address.Property(a => a.Street).HasColumnName("street").IsRequired().HasMaxLength(200);
            address.Property(a => a.City).HasColumnName("city").IsRequired().HasMaxLength(100);
            address.Property(a => a.State).HasColumnName("state").IsRequired().HasMaxLength(2);
            address.Property(a => a.ZipCode).HasColumnName("zip_code").IsRequired().HasMaxLength(10);
            address.Property(a => a.Latitude).HasColumnName("latitude");
            address.Property(a => a.Longitude).HasColumnName("longitude");
        });
        builder.Navigation(j => j.Address).IsRequired();

        // JobPhoto (Part 3.1.3) — mapped as an owned collection so there is
        // no top-level `DbSet<JobPhoto>`: the only way to read or write
        // photos is through `Job.Photos` / `Job.AddPhoto`.
        builder.OwnsMany(j => j.Photos, photos =>
        {
            photos.ToTable("job_photos", JobsDbContext.Schema);
            photos.WithOwner().HasForeignKey("job_id");
            photos.HasKey(p => p.Id);
            photos.Property(p => p.Id).HasColumnName("id").ValueGeneratedNever();
            photos.Property(p => p.Url).HasColumnName("url").IsRequired().HasMaxLength(2048);
            photos.Property(p => p.CapturedAt).HasColumnName("captured_at").IsRequired();
            photos.Property(p => p.Caption).HasColumnName("caption").HasMaxLength(500);
            photos.HasIndex("job_id").HasDatabaseName("ix_job_photos_job_id");
        });
        builder.Navigation(j => j.Photos).UsePropertyAccessMode(PropertyAccessMode.Field);

        // Part 4.1(4) — multi-tenant, status-filter and date-range indexes.
        builder.HasIndex(j => j.OrganizationId).HasDatabaseName("ix_jobs_organization_id");
        builder.HasIndex(j => new { j.OrganizationId, j.Status }).HasDatabaseName("ix_jobs_organization_id_status");
        builder.HasIndex(j => j.ScheduledDate).HasDatabaseName("ix_jobs_scheduled_date");
    }
}
