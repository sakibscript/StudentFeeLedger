
using BLL.DTOs;
using DAL.Entities;
using DAL.Interfaces;

namespace BLL.Services
{
    public class StudentService
    {
        private readonly IStudentRepo _studentRepo;

        public StudentService(IStudentRepo studentRepo)
        {
            _studentRepo = studentRepo;
        }

        public async Task<List<StudentListDTO>> GetAll(string search)
        {
            var students = await _studentRepo.GetAll(search);

            return students.Select(x => new StudentListDTO
            {
                StudentId = x.Id,
                StudentName = x.Name,
                MobileNumber = x.Mobile,
                Email = x.Email,
                Address = x.Address,
                BranchName = x.Branch.Name,
                ProgramName = x.Program.Name,
                TotalFee = x.TotalFee,
                TotalDiscount = x.TotalDiscount,
                TotalPayable = x.TotalPayable
            }).ToList();
        }

        public async Task<StudentDetailsDTO?> GetById(long id)
        {
            var student = await _studentRepo.GetById(id);

            if (student == null)
            {
                return null;
            }

            return new StudentDetailsDTO
            {
                StudentId = student.Id,
                StudentName = student.Name,
                MobileNumber = student.Mobile,
                Email = student.Email,
                Address = student.Address,
                BranchName = student.Branch.Name,
                ProgramName = student.Program.Name,
                TotalFee = student.TotalFee,
                TotalDiscount = student.TotalDiscount,
                TotalPayable = student.TotalPayable,

                StudentCourses = student.StudentCourses
                    .Select(x => new StudentCourseDTO
                    {
                        CourseId = x.CourseId,
                        CourseName = x.CourseNameSnapshot,
                        Fee = x.FeeSnapshot,
                        DiscountAmount = x.DiscountAmount,
                        PayableAmount = x.PayableAmount
                    }).ToList()
            };
        }

        public async Task<StudentDetailsDTO> Add(StudentAdmissionDTO dto)
        {
            if (dto.CourseIds == null || dto.CourseIds.Count == 0)
            {
                throw new InvalidOperationException(
                    "Please select at least one course.");
            }

            if (dto.CourseIds.Distinct().Count() != dto.CourseIds.Count)
            {
                throw new InvalidOperationException(
                    "Duplicate course selection is not allowed.");
            }

            string name = dto.StudentName.Trim();
            string mobile = dto.MobileNumber.Trim();

            string? email = string.IsNullOrWhiteSpace(dto.Email)
                ? null
                : dto.Email.Trim().ToLowerInvariant();

            string? address = string.IsNullOrWhiteSpace(dto.Address)
                ? null
                : dto.Address.Trim();

            if (await _studentRepo.IsMobileExists(mobile))
            {
                throw new InvalidOperationException(
                    "This mobile number is already registered.");
            }

            if (email != null &&
                await _studentRepo.IsEmailExists(email))
            {
                throw new InvalidOperationException(
                    "This email address is already registered.");
            }

            if (!await _studentRepo.IsBranchActive(dto.BranchId))
            {
                throw new InvalidOperationException(
                    "Selected branch is not available.");
            }

            if (!await _studentRepo.IsProgramActive(dto.ProgramId))
            {
                throw new InvalidOperationException(
                    "Selected program is not available.");
            }

            var courses = await _studentRepo.GetActiveCourses(
                dto.ProgramId,
                dto.CourseIds);

            if (courses.Count != dto.CourseIds.Count)
            {
                throw new InvalidOperationException(
                    "One or more selected courses are invalid or inactive.");
            }

            decimal totalFee = courses.Sum(x => x.Fee);

            decimal totalDiscount = decimal.Round(
                totalFee * dto.DiscountPercentage / 100m,
                0,
                MidpointRounding.AwayFromZero);

            decimal totalPayable = totalFee - totalDiscount;

            var student = new Student
            {
                Name = name,
                Mobile = mobile,
                Email = email,
                Address = address,
                BranchId = dto.BranchId,
                ProgramId = dto.ProgramId,
                DiscountPercent = dto.DiscountPercentage,
                TotalFee = totalFee,
                TotalDiscount = totalDiscount,
                TotalPayable = totalPayable,
                AdmittedAt = DateTime.UtcNow
            };

            decimal allocatedDiscount = 0;

            for (int i = 0; i < courses.Count; i++)
            {
                var course = courses[i];

                decimal courseDiscount;

                if (i == courses.Count - 1)
                {
                    courseDiscount = totalDiscount - allocatedDiscount;
                }
                else
                {
                    courseDiscount = totalFee == 0
                        ? 0
                        : decimal.Floor(totalDiscount * course.Fee / totalFee);

                    allocatedDiscount += courseDiscount;
                }

                student.StudentCourses.Add(new StudentCourse
                {
                    CourseId = course.Id,
                    CourseNameSnapshot = course.Name,
                    FeeSnapshot = course.Fee,
                    DiscountAmount = courseDiscount,
                    PayableAmount = course.Fee - courseDiscount
                });
            }

            bool result = await _studentRepo.Add(student);

            if (!result)
            {
                throw new InvalidOperationException(
                    "Student admission could not be completed.");
            }

            var createdStudent = await _studentRepo.GetById(student.Id);

            if (createdStudent == null)
            {
                throw new InvalidOperationException(
                    "Student was created, but details could not be loaded.");
            }

            return await GetById(student.Id)
                ?? throw new InvalidOperationException(
                    "Student details could not be loaded.");
        }

        public async Task<bool> Update(long id, StudentUpdateDTO dto)
        {
            var student = await _studentRepo.GetById(id);

            if (student == null)
            {
                return false;
            }

            string mobile = dto.MobileNumber.Trim();

            string? email = string.IsNullOrWhiteSpace(dto.Email)
                ? null
                : dto.Email.Trim().ToLowerInvariant();

            if (await _studentRepo.IsMobileExists(mobile, id))
            {
                throw new InvalidOperationException(
                    "This mobile number is already registered.");
            }

            if (email != null &&
                await _studentRepo.IsEmailExists(email, id))
            {
                throw new InvalidOperationException(
                    "This email address is already registered.");
            }

            student.Name = dto.StudentName.Trim();
            student.Mobile = mobile;
            student.Email = email;
            student.Address = string.IsNullOrWhiteSpace(dto.Address)
                ? null
                : dto.Address.Trim();

            return await _studentRepo.Update(student);
        }
    }
}
