
using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DAL.Repos
{
    public class StudentRepo : IStudentRepo
    {
        private readonly AppDbContext _context;

        public StudentRepo(AppDbContext context)
        {
            _context = context;
        }

        public async Task<List<Student>> GetAll(string search)
        {
            var query = _context.Students
                .AsNoTracking()
                .Include(x => x.Branch)
                .Include(x => x.Program)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                string keyword = search.Trim().ToLower();

                query = query.Where(x =>
                    x.Name.ToLower().Contains(keyword) ||
                    x.Mobile.Contains(keyword) ||
                    (x.Email != null &&
                     x.Email.ToLower().Contains(keyword)));
            }

            return await query
                .OrderByDescending(x => x.Id)
                .ToListAsync();
        }

        public async Task<Student?> GetById(long id)
        {
            return await _context.Students
                .AsNoTracking()
                .Include(x => x.Branch)
                .Include(x => x.Program)
                .Include(x => x.StudentCourses)
                    .ThenInclude(x => x.Course)
                .Include(x => x.Payments)
                    .ThenInclude(x => x.Reversal)
                .FirstOrDefaultAsync(x => x.Id == id);
        }

        public async Task<bool> IsBranchActive(long branchId)
        {
            return await _context.Branches.AnyAsync(x =>
                x.Id == branchId && x.IsActive);
        }

        public async Task<bool> IsProgramActive(long programId)
        {
            return await _context.Programs.AnyAsync(x =>
                x.Id == programId && x.IsActive);
        }

        public async Task<List<Course>> GetActiveCourses(
            long programId,
            List<long> courseIds)
        {
            return await _context.Courses
                .AsNoTracking()
                .Where(x =>
                    x.ProgramId == programId &&
                    x.IsActive &&
                    courseIds.Contains(x.Id))
                .OrderBy(x => x.Id)
                .ToListAsync();
        }

        public async Task<bool> IsMobileExists(
            string mobile,
            long? excludeStudentId = null)
        {
            return await _context.Students.AnyAsync(x =>
                x.Mobile == mobile &&
                (!excludeStudentId.HasValue ||
                 x.Id != excludeStudentId.Value));
        }

        public async Task<bool> IsEmailExists(
            string email,
            long? excludeStudentId = null)
        {
            string normalizedEmail = email.Trim().ToLower();

            return await _context.Students.AnyAsync(x =>
                x.Email != null &&
                x.Email.ToLower() == normalizedEmail &&
                (!excludeStudentId.HasValue ||
                 x.Id != excludeStudentId.Value));
        }

        public async Task<bool> Add(Student student)
        {
            await _context.Students.AddAsync(student);

            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> Update(Student student)
        {
            var existingStudent = await _context.Students
                .FirstOrDefaultAsync(x => x.Id == student.Id);

            if (existingStudent == null)
            {
                return false;
            }

            existingStudent.Name = student.Name;
            existingStudent.Mobile = student.Mobile;
            existingStudent.Email = student.Email;
            existingStudent.Address = student.Address;

            return await _context.SaveChangesAsync() > 0;
        }
    }
}
