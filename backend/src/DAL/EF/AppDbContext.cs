using Microsoft.EntityFrameworkCore;
using DAL.Entities;

namespace DAL.EF;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Branch> Branches => Set<Branch>();
    public DbSet<AcademicProgram> Programs => Set<AcademicProgram>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<StudentCourse> StudentCourses => Set<StudentCourse>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<PaymentReversal> PaymentReversals => Set<PaymentReversal>();
    public DbSet<BranchReceiptCounter> BranchReceiptCounters => Set<BranchReceiptCounter>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Branch
        modelBuilder.Entity<Branch>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(150).IsRequired();
            entity.Property(x => x.Code).HasMaxLength(20).IsRequired();
            entity.HasIndex(x => x.Code).IsUnique();
        });

        // Academic Program
        modelBuilder.Entity<AcademicProgram>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(150).IsRequired();
        });

        // Course
        modelBuilder.Entity<Course>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(150).IsRequired();
            entity.Property(x => x.Fee).HasPrecision(18, 0);

            entity.HasOne(x => x.Program)
                .WithMany(x => x.Courses)
                .HasForeignKey(x => x.ProgramId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Student
        modelBuilder.Entity<Student>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Name).HasMaxLength(150).IsRequired();
            entity.Property(x => x.Mobile).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Email)
    .HasMaxLength(150);

            entity.Property(x => x.Address)
                .HasMaxLength(500);

            entity.HasIndex(x => x.Mobile)
                .IsUnique();

            entity.HasIndex(x => x.Email)
                .IsUnique();
            entity.Property(x => x.DiscountPercent).HasPrecision(5, 2);
            entity.Property(x => x.TotalFee).HasPrecision(18, 0);
            entity.Property(x => x.TotalDiscount).HasPrecision(18, 0);
            entity.Property(x => x.TotalPayable).HasPrecision(18, 0);
            entity.HasOne(x => x.Branch)
    .WithMany()
    .HasForeignKey(x => x.BranchId)
    .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Program)
                .WithMany()
                .HasForeignKey(x => x.ProgramId)
                .OnDelete(DeleteBehavior.Restrict);

        });

        // Student Course
        modelBuilder.Entity<StudentCourse>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.CourseNameSnapshot).HasMaxLength(150).IsRequired();
            entity.Property(x => x.FeeSnapshot).HasPrecision(18, 0);
            entity.Property(x => x.DiscountAmount).HasPrecision(18, 0);
            entity.Property(x => x.PayableAmount).HasPrecision(18, 0);

            entity.HasOne(x => x.Student)
                .WithMany(x => x.StudentCourses)
                .HasForeignKey(x => x.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(x => x.Course)
                .WithMany()
                .HasForeignKey(x => x.CourseId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => new { x.StudentId, x.CourseId }).IsUnique();
        });

        // Payment

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.Property(x => x.ReceiptNumber)
                .HasMaxLength(10)
                .IsRequired();

            entity.Property(x => x.Amount)
                .HasPrecision(18, 0);

            entity.Property(x => x.PaymentMethod)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.ChequeNumber)
                .HasMaxLength(50);

            entity.Property(x => x.BankName)
                .HasMaxLength(150);

            entity.Property(x => x.TransactionId)
                .HasMaxLength(100);

            entity.Property(x => x.ProviderName)
                .HasMaxLength(50);

            entity.Property(x => x.SenderMobileNumber)
                .HasMaxLength(20);

            entity.Property(x => x.ChequeStatus)
                .HasMaxLength(20);

            entity.HasIndex(x => x.ReceiptNumber)
                .IsUnique();

            entity.HasOne(x => x.Student)
                .WithMany(x => x.Payments)
                .HasForeignKey(x => x.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Branch)
                .WithMany()
                .HasForeignKey(x => x.BranchId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // Payment Reversal
        modelBuilder.Entity<PaymentReversal>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Reason).HasMaxLength(500).IsRequired();

            entity.HasIndex(x => x.PaymentId).IsUnique();

            entity.HasOne(x => x.Payment)
                .WithOne(x => x.Reversal)
                .HasForeignKey<PaymentReversal>(x => x.PaymentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Branch Receipt Counter
        modelBuilder.Entity<BranchReceiptCounter>(entity =>
        {
            entity.HasKey(x => x.BranchId);

            entity.HasOne(x => x.Branch)
                .WithOne()
                .HasForeignKey<BranchReceiptCounter>(x => x.BranchId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
