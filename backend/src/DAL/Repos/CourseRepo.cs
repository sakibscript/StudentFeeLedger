using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DAL.Repos
{
    public class CourseRepo : ICourseRepo
    {
        private readonly AppDbContext _context;

        public CourseRepo(AppDbContext context)
        {
            _context = context;
        }

        public async Task<List<Course>> GetAll()
        {
            return await _context.Courses
                .AsNoTracking()
                .Include(x => x.Program)
                .OrderBy(x => x.Program.Name)
                .ThenBy(x => x.Name)
                .ToListAsync();
        }

        public async Task<Course> GetById(long id)
        {
            return await _context.Courses
                .AsNoTracking()
                .Include(x => x.Program)
                .FirstOrDefaultAsync(x => x.Id == id);
        }

        public async Task<bool> IsNameExists(long programId, string name)
        {
            string normalizedName = name.Trim().ToLower();

            return await _context.Courses.AnyAsync(x =>
                x.ProgramId == programId &&
                x.Name.ToLower() == normalizedName);
        }

        public async Task<bool> IsNameExists(
            long programId, string name, long excludeId)
        {
            string normalizedName = name.Trim().ToLower();

            return await _context.Courses.AnyAsync(x =>
                x.ProgramId == programId &&
                x.Name.ToLower() == normalizedName &&
                x.Id != excludeId);
        }

        public async Task<bool> IsProgramExists(long programId)
        {
            return await _context.Programs
                .AnyAsync(x => x.Id == programId && x.IsActive);
        }

        public async Task<bool> IsUsed(long id)
        {
            return await _context.StudentCourses
                .AnyAsync(x => x.CourseId == id);
        }

        public async Task<bool> Add(Course course)
        {
            await _context.Courses.AddAsync(course);
            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> Update(Course course)
        {
            var existingCourse = await _context.Courses
                .FirstOrDefaultAsync(x => x.Id == course.Id);

            if (existingCourse == null)
            {
                return false;
            }

            existingCourse.Name = course.Name;
            existingCourse.ProgramId = course.ProgramId;
            existingCourse.Fee = course.Fee;
            existingCourse.IsActive = course.IsActive;

            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> Delete(long id)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(x => x.Id == id);

            if (course == null)
            {
                return false;
            }

            _context.Courses.Remove(course);
            return await _context.SaveChangesAsync() > 0;
        }
    }
}
