
using BLL.DTOs;
using BLL.Services;
using DAL.Entities;
using DAL.Interfaces;
using Moq;

namespace StudentLedger.UnitTests
{
    public class StudentServiceTests
    {
        private readonly Mock<IStudentRepo> _repoMock;
        private readonly StudentService _service;

        public StudentServiceTests()
        {
            _repoMock = new Mock<IStudentRepo>();
            _service = new StudentService(_repoMock.Object);
        }

        private static Student CreateStudent()
        {
            return new Student
            {
                Id = 1,
                Name = "Test Student",
                Mobile = "01712345678",
                Email = "test@example.com",
                Address = "Dhaka",
                BranchId = 1,
                ProgramId = 1,
                TotalFee = 1500,
                TotalDiscount = 150,
                TotalPayable = 1350,
                Branch = new Branch { Name = "Dhaka Branch" },
                Program = new AcademicProgram { Name = "CSE" },
                StudentCourses = new List<StudentCourse>
                {
                    new StudentCourse
                    {
                        CourseId = 1,
                        CourseNameSnapshot = "C#",
                        FeeSnapshot = 1000,
                        DiscountAmount = 100,
                        PayableAmount = 900
                    },
                    new StudentCourse
                    {
                        CourseId = 2,
                        CourseNameSnapshot = "ASP.NET",
                        FeeSnapshot = 500,
                        DiscountAmount = 50,
                        PayableAmount = 450
                    }
                }
            };
        }

        private static StudentAdmissionDTO CreateAdmissionDTO()
        {
            return new StudentAdmissionDTO
            {
                StudentName = " Test Student ",
                MobileNumber = "01712345678",
                Email = "TEST@EXAMPLE.COM",
                Address = " Dhaka ",
                BranchId = 1,
                ProgramId = 1,
                CourseIds = new List<long> { 1, 2 },
                DiscountPercentage = 10
            };
        }

        private void SetupValidAdmission()
        {
            _repoMock.Setup(x => x.IsMobileExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsEmailExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsBranchActive(1))
                .ReturnsAsync(true);

            _repoMock.Setup(x => x.IsProgramActive(1))
                .ReturnsAsync(true);

            _repoMock.Setup(x => x.GetActiveCourses(
                1, It.IsAny<List<long>>()))
                .ReturnsAsync(new List<Course>
                {
                    new Course
                    {
                        Id = 1,
                        ProgramId = 1,
                        Name = "C#",
                        Fee = 1000,
                        IsActive = true
                    },
                    new Course
                    {
                        Id = 2,
                        ProgramId = 1,
                        Name = "ASP.NET",
                        Fee = 500,
                        IsActive = true
                    }
                });
        }

        [Fact]
        public async Task GetAll_ShouldReturnStudentList()
        {
            var students = new List<Student>
            {
                CreateStudent()
            };

            _repoMock.Setup(x => x.GetAll("Test"))
                .ReturnsAsync(students);

            var result = await _service.GetAll("Test");

            Assert.Single(result);
            Assert.Equal("Test Student", result[0].StudentName);
            Assert.Equal("Dhaka Branch", result[0].BranchName);
            Assert.Equal("CSE", result[0].ProgramName);
            Assert.Equal(1350, result[0].TotalPayable);
        }

        [Fact]
        public async Task GetById_ShouldReturnStudentDetails()
        {
            var student = CreateStudent();

            _repoMock.Setup(x => x.GetById(1))
                .ReturnsAsync(student);

            var result = await _service.GetById(1);

            Assert.NotNull(result);
            Assert.Equal("Test Student", result.StudentName);
            Assert.Equal(2, result.StudentCourses.Count);
            Assert.Equal(1350, result.TotalPayable);
        }

        [Fact]
        public async Task GetById_ShouldReturnNull_WhenStudentNotFound()
        {
            _repoMock.Setup(x => x.GetById(99))
                .ReturnsAsync((Student?)null);

            var result = await _service.GetById(99);

            Assert.Null(result);
        }


        [Fact]
        public async Task Add_ShouldCreateStudentSuccessfully()
        {
            SetupValidAdmission();

            Student? savedStudent = null;

            _repoMock.Setup(x => x.Add(It.IsAny<Student>()))
                .Callback<Student>(student =>
                {
                    student.Id = 1;

                    // Mock navigation properties
                    student.Branch = new Branch
                    {
                        Name = "Dhaka Branch"
                    };

                    student.Program = new AcademicProgram
                    {
                        Name = "CSE"
                    };

                    savedStudent = student;
                })
                .ReturnsAsync(true);

            _repoMock.Setup(x => x.GetById(1))
                .ReturnsAsync(() => savedStudent);

            var result = await _service.Add(CreateAdmissionDTO());

            Assert.NotNull(result);
            Assert.Equal("Test Student", result.StudentName);
            Assert.Equal("test@example.com", result.Email);
            Assert.Equal("Dhaka Branch", result.BranchName);
            Assert.Equal("CSE", result.ProgramName);
            Assert.Equal(1500, result.TotalFee);
            Assert.Equal(150, result.TotalDiscount);
            Assert.Equal(1350, result.TotalPayable);
            Assert.Equal(2, result.StudentCourses.Count);
        }


        [Fact]
        public async Task Add_ShouldRejectDuplicateMobile()
        {
            var dto = CreateAdmissionDTO();

            _repoMock.Setup(x => x.IsMobileExists(
                dto.MobileNumber.Trim(), It.IsAny<long?>()))
                .ReturnsAsync(true);

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(dto));

            Assert.Equal(
                "This mobile number is already registered.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectDuplicateEmail()
        {
            var dto = CreateAdmissionDTO();

            _repoMock.Setup(x => x.IsMobileExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsEmailExists(
                "test@example.com", It.IsAny<long?>()))
                .ReturnsAsync(true);

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(dto));

            Assert.Equal(
                "This email address is already registered.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectInactiveBranch()
        {
            var dto = CreateAdmissionDTO();

            _repoMock.Setup(x => x.IsMobileExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsEmailExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsBranchActive(1))
                .ReturnsAsync(false);

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(dto));

            Assert.Equal(
                "Selected branch is not available.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectInactiveProgram()
        {
            var dto = CreateAdmissionDTO();

            _repoMock.Setup(x => x.IsMobileExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsEmailExists(
                It.IsAny<string>(), It.IsAny<long?>()))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsBranchActive(1))
                .ReturnsAsync(true);

            _repoMock.Setup(x => x.IsProgramActive(1))
                .ReturnsAsync(false);

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(dto));

            Assert.Equal(
                "Selected program is not available.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectInvalidCourses()
        {
            SetupValidAdmission();

            _repoMock.Setup(x => x.GetActiveCourses(
                1, It.IsAny<List<long>>()))
                .ReturnsAsync(new List<Course>
                {
                    new Course
                    {
                        Id = 1,
                        ProgramId = 1,
                        Name = "C#",
                        Fee = 1000
                    }
                });

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(CreateAdmissionDTO()));

            Assert.Equal(
                "One or more selected courses are invalid or inactive.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectDuplicateCourseIds()
        {
            var dto = CreateAdmissionDTO();
            dto.CourseIds = new List<long> { 1, 1 };

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(dto));

            Assert.Equal(
                "Duplicate course selection is not allowed.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectEmptyCourseList()
        {
            var dto = CreateAdmissionDTO();
            dto.CourseIds = new List<long>();

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(dto));

            Assert.Equal(
                "Please select at least one course.",
                exception.Message);
        }

        [Fact]
        public async Task Add_ShouldRejectWhenRepositoryAddFails()
        {
            SetupValidAdmission();

            _repoMock.Setup(x => x.Add(It.IsAny<Student>()))
                .ReturnsAsync(false);

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Add(CreateAdmissionDTO()));

            Assert.Equal(
                "Student admission could not be completed.",
                exception.Message);
        }

        [Fact]
        public async Task Update_ShouldReturnFalse_WhenStudentNotFound()
        {
            _repoMock.Setup(x => x.GetById(99))
                .ReturnsAsync((Student?)null);

            var result = await _service.Update(99, new StudentUpdateDTO());

            Assert.False(result);
        }

        [Fact]
        public async Task Update_ShouldRejectDuplicateMobile()
        {
            var student = CreateStudent();

            _repoMock.Setup(x => x.GetById(1))
                .ReturnsAsync(student);

            _repoMock.Setup(x => x.IsMobileExists(
                "01812345678", 1))
                .ReturnsAsync(true);

            var dto = new StudentUpdateDTO
            {
                StudentName = "Updated Student",
                MobileNumber = "01812345678"
            };

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Update(1, dto));

            Assert.Equal(
                "This mobile number is already registered.",
                exception.Message);
        }

        [Fact]
        public async Task Update_ShouldRejectDuplicateEmail()
        {
            var student = CreateStudent();

            _repoMock.Setup(x => x.GetById(1))
                .ReturnsAsync(student);

            _repoMock.Setup(x => x.IsMobileExists(
                "01812345678", 1))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsEmailExists(
                "other@example.com", 1))
                .ReturnsAsync(true);

            var dto = new StudentUpdateDTO
            {
                StudentName = "Updated Student",
                MobileNumber = "01812345678",
                Email = "other@example.com"
            };

            var exception = await Assert.ThrowsAsync<InvalidOperationException>(
                () => _service.Update(1, dto));

            Assert.Equal(
                "This email address is already registered.",
                exception.Message);
        }

        [Fact]
        public async Task Update_ShouldUpdateStudentSuccessfully()
        {
            var student = CreateStudent();

            _repoMock.Setup(x => x.GetById(1))
                .ReturnsAsync(student);

            _repoMock.Setup(x => x.IsMobileExists(
                "01812345678", 1))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.IsEmailExists(
                "updated@example.com", 1))
                .ReturnsAsync(false);

            _repoMock.Setup(x => x.Update(student))
                .ReturnsAsync(true);

            var dto = new StudentUpdateDTO
            {
                StudentName = " Updated Student ",
                MobileNumber = "01812345678",
                Email = "UPDATED@EXAMPLE.COM",
                Address = " Chittagong "
            };

            var result = await _service.Update(1, dto);

            Assert.True(result);
            Assert.Equal("Updated Student", student.Name);
            Assert.Equal("01812345678", student.Mobile);
            Assert.Equal("updated@example.com", student.Email);
            Assert.Equal("Chittagong", student.Address);
        }
    }
}
