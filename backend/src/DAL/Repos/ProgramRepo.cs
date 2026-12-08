
using DAL.EF;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DAL.Repos
{
    public class ProgramRepo : IProgramRepo
    {
        private readonly AppDbContext _context;

        public ProgramRepo(AppDbContext context)
        {
            _context = context;
        }

        public async Task<List<AcademicProgram>> GetAll()
        {
            return await _context.Programs
                .AsNoTracking()
                .OrderBy(x => x.Name)
                .ToListAsync();
        }

        public async Task<AcademicProgram> GetById(long id)
        {
            return await _context.Programs
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id);
        }

        public async Task<bool> Add(AcademicProgram program)
        {
            await _context.Programs.AddAsync(program);
            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> IsNameExists(string name)
        {
            string normalizedName = name.Trim().ToLower();

            return await _context.Programs
                .AnyAsync(x => x.Name.ToLower() == normalizedName);
        }

        public async Task<bool> IsNameExists(string name, long excludeId)
        {
            string normalizedName = name.Trim().ToLower();

            return await _context.Programs.AnyAsync(x =>
                x.Name.ToLower() == normalizedName &&
                x.Id != excludeId);
        }

        public async Task<bool> IsUsed(long id)
        {
            bool hasCourses = await _context.Courses
                .AnyAsync(x => x.ProgramId == id);

            bool hasStudents = await _context.Students
                .AnyAsync(x => x.ProgramId == id);

            return hasCourses || hasStudents;
        }

        public async Task<bool> Update(AcademicProgram program)
        {
            _context.Programs.Update(program);
            return await _context.SaveChangesAsync() > 0;
        }

        public async Task<bool> Delete(long id)
        {
            var program = await _context.Programs
                .FirstOrDefaultAsync(x => x.Id == id);

            if (program == null)
            {
                return false;
            }

            _context.Programs.Remove(program);

            return await _context.SaveChangesAsync() > 0;
        }
    }
}
