using BLL.Services;
using DAL;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace BLL
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddBLL(
            this IServiceCollection services,
            IConfiguration configuration)
        {
            services.AddDAL(configuration);
            services.AddScoped<BranchService>();
            services.AddScoped<ProgramService>();
            services.AddScoped<CourseService>();
            services.AddScoped<StudentService>();
            services.AddScoped<PaymentService>();
            services.AddScoped<DailyCollectionService>();
            services.AddScoped<BranchDueReportService>();
            return services;


        }
    }
}