
using BLL.DTOs;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.Extensions.Caching.Distributed;
using System.Text.Json;

namespace BLL.Services
{
    public class CourseService
    {
        private readonly ICourseRepo _courseRepo;
        private readonly IDistributedCache _cache;

        private const string CourseListCacheKey = "courses:all:v1";

        public CourseService(
            ICourseRepo courseRepo,
            IDistributedCache cache)
        {
            _courseRepo = courseRepo;
            _cache = cache;
        }

        public async Task<List<CourseDTO>> GetAll()
        {
            // Check Redis Cache first
            var cachedCourses = await _cache.GetStringAsync(
                CourseListCacheKey);

            if (!string.IsNullOrEmpty(cachedCourses))
            {
                var coursesFromCache =
                    JsonSerializer.Deserialize<List<CourseDTO>>(cachedCourses);

                if (coursesFromCache != null)
                {
                    return coursesFromCache;
                }
            }

            // If cache is empty, get data from PostgreSQL
            var courses = await _courseRepo.GetAll();

            var courseDTOs = courses.Select(course => new CourseDTO
            {
                CourseId = course.Id,
                ProgramId = course.ProgramId,
                CourseName = course.Name,
                Fee = course.Fee,
                IsActive = course.IsActive
            }).ToList();

            // Save data in Redis for 10 minutes
            var serializedCourses = JsonSerializer.Serialize(courseDTOs);

            var cacheOptions = new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10)
            };

            await _cache.SetStringAsync(
                CourseListCacheKey,
                serializedCourses,
                cacheOptions);

            return courseDTOs;
        }

        public async Task<CourseDTO> GetById(long id)
        {
            var course = await _courseRepo.GetById(id);

            if (course == null)
            {
                return null;
            }

            return new CourseDTO
            {
                CourseId = course.Id,
                ProgramId = course.ProgramId,
                CourseName = course.Name,
                Fee = course.Fee,
                IsActive = course.IsActive
            };
        }

        public async Task<bool> Add(CourseDTO courseDTO)
        {
            string courseName = courseDTO.CourseName.Trim();

            if (!await _courseRepo.IsProgramExists(courseDTO.ProgramId))
            {
                throw new KeyNotFoundException("Active program not found.");
            }

            if (await _courseRepo.IsNameExists(courseDTO.ProgramId, courseName))
            {
                throw new InvalidOperationException(
                    "A course with this name already exists in this program.");
            }

            var course = new Course
            {
                ProgramId = courseDTO.ProgramId,
                Name = courseName,
                Fee = decimal.Round(courseDTO.Fee, 0),
                IsActive = courseDTO.IsActive
            };

            bool result = await _courseRepo.Add(course);

            if (result)
            {
                await InvalidateCourseCache();
            }

            return result;
        }

        public async Task<bool> Update(long id, CourseDTO courseDTO)
        {
            var existingCourse = await _courseRepo.GetById(id);

            if (existingCourse == null)
            {
                throw new KeyNotFoundException("Course not found.");
            }

            string courseName = courseDTO.CourseName.Trim();

            if (!await _courseRepo.IsProgramExists(courseDTO.ProgramId))
            {
                throw new KeyNotFoundException("Active program not found.");
            }

            if (await _courseRepo.IsNameExists(
                courseDTO.ProgramId, courseName, id))
            {
                throw new InvalidOperationException(
                    "A course with this name already exists in this program.");
            }

            bool isUsed = await _courseRepo.IsUsed(id);

            if (isUsed && existingCourse.ProgramId != courseDTO.ProgramId)
            {
                throw new InvalidOperationException(
                    "Program cannot be changed because this course is already used by a student.");
            }

            var course = new Course
            {
                Id = id,
                ProgramId = courseDTO.ProgramId,
                Name = courseName,
                Fee = decimal.Round(courseDTO.Fee, 0),
                IsActive = courseDTO.IsActive
            };

            bool result = await _courseRepo.Update(course);

            if (result)
            {
                await InvalidateCourseCache();
            }

            return result;
        }

        public async Task<bool> UpdateFee(long id, CourseFeeUpdateDTO feeDTO)
        {
            var course = await _courseRepo.GetById(id);

            if (course == null)
            {
                throw new KeyNotFoundException("Course not found.");
            }

            course.Fee = decimal.Round(feeDTO.Fee, 0);

            bool result = await _courseRepo.Update(course);

            if (result)
            {
                await InvalidateCourseCache();
            }

            return result;
        }

        public async Task<bool> UpdateStatus(long id, CourseStatusDTO statusDTO)
        {
            var course = await _courseRepo.GetById(id);

            if (course == null)
            {
                throw new KeyNotFoundException("Course not found.");
            }

            course.IsActive = statusDTO.IsActive;

            bool result = await _courseRepo.Update(course);

            if (result)
            {
                await InvalidateCourseCache();
            }

            return result;
        }

        public async Task<bool> Delete(long id)
        {
            var course = await _courseRepo.GetById(id);

            if (course == null)
            {
                throw new KeyNotFoundException("Course not found.");
            }

            if (await _courseRepo.IsUsed(id))
            {
                throw new InvalidOperationException(
                    "This course cannot be deleted because it is already assigned to a student.");
            }

            bool result = await _courseRepo.Delete(id);

            if (result)
            {
                await InvalidateCourseCache();
            }

            return result;
        }

        private async Task InvalidateCourseCache()
        {
            await _cache.RemoveAsync(CourseListCacheKey);
        }
    }
}
