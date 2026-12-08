
using DAL.EF;
using DAL.Interfaces;
using DAL.Repos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace DAL
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddDAL(
            this IServiceCollection services,
            IConfiguration configuration)
        {
            services.AddDbContext<AppDbContext>(options =>
                options.UseNpgsql(
                    configuration.GetConnectionString("DefaultConnection")
                )
            );

            services.AddStackExchangeRedisCache(options =>
            {
                options.Configuration =
                    configuration["Redis:ConnectionString"];

                options.InstanceName = "StudentLedger:";
            });

            services.AddScoped<IBranchRepo, BranchRepo>();
            services.AddScoped<IProgramRepo, ProgramRepo>();
            services.AddScoped<ICourseRepo, CourseRepo>();
            services.AddScoped<IStudentRepo, StudentRepo>();
            services.AddScoped<IPaymentRepo, PaymentRepo>();
            services.AddScoped<IDailyCollectionRepo, DailyCollectionRepo>();
            services.AddScoped<IBranchDueReportRepo, BranchDueReportRepo>();
            return services;



        }
    }
}
