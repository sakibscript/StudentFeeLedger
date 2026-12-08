
using BLL.DTOs;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.Extensions.Caching.Distributed;
using System.Text.Json;

namespace BLL.Services
{
    public class ProgramService
    {
        private readonly IProgramRepo _programRepo;
        private readonly IDistributedCache _cache;

        private const string ProgramListCacheKey = "programs:all:v1";

        public ProgramService(
            IProgramRepo programRepo,
            IDistributedCache cache)
        {
            _programRepo = programRepo;
            _cache = cache;
        }

        public async Task<List<ProgramDTO>> GetAll()
        {
            var cachedPrograms = await _cache.GetStringAsync(
                ProgramListCacheKey);

            if (!string.IsNullOrEmpty(cachedPrograms))
            {
                var programsFromCache =
                    JsonSerializer.Deserialize<List<ProgramDTO>>(cachedPrograms);

                if (programsFromCache != null)
                {
                    return programsFromCache;
                }
            }

            var programs = await _programRepo.GetAll();

            var programDTOs = programs.Select(program => new ProgramDTO
            {
                ProgramId = program.Id,
                ProgramName = program.Name,
                IsActive = program.IsActive
            }).ToList();

            var serializedPrograms = JsonSerializer.Serialize(programDTOs);

            var cacheOptions = new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10)
            };

            await _cache.SetStringAsync(
                ProgramListCacheKey,
                serializedPrograms,
                cacheOptions);

            return programDTOs;
        }

        public async Task<ProgramDTO> GetById(long id)
        {
            var program = await _programRepo.GetById(id);

            if (program == null)
            {
                return null;
            }

            return new ProgramDTO
            {
                ProgramId = program.Id,
                ProgramName = program.Name,
                IsActive = program.IsActive
            };
        }

        public async Task<bool> Add(ProgramDTO programDTO)
        {
            string programName = programDTO.ProgramName.Trim();

            if (await _programRepo.IsNameExists(programName))
            {
                throw new InvalidOperationException(
                    "A program with this name already exists.");
            }

            var program = new AcademicProgram
            {
                Name = programName,
                IsActive = programDTO.IsActive
            };

            bool result = await _programRepo.Add(program);

            if (result)
            {
                await InvalidateProgramCache();
            }

            return result;
        }

        public async Task<bool> Update(long id, ProgramDTO programDTO)
        {
            var program = await _programRepo.GetById(id);

            if (program == null)
            {
                throw new KeyNotFoundException("Program not found.");
            }

            string programName = programDTO.ProgramName.Trim();

            if (await _programRepo.IsNameExists(programName, id))
            {
                throw new InvalidOperationException(
                    "A program with this name already exists.");
            }

            bool isUsed = await _programRepo.IsUsed(id);

            if (isUsed &&
                !string.Equals(program.Name, programName,
                    StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException(
                    "Program name cannot be changed because it is already in use.");
            }

            program.Name = programName;
            program.IsActive = programDTO.IsActive;

            bool result = await _programRepo.Update(program);

            if (result)
            {
                await InvalidateProgramCache();
            }

            return result;
        }

        public async Task<bool> UpdateStatus(
            long id, ProgramStatusDTO statusDTO)
        {
            var program = await _programRepo.GetById(id);

            if (program == null)
            {
                throw new KeyNotFoundException("Program not found.");
            }

            program.IsActive = statusDTO.IsActive;

            bool result = await _programRepo.Update(program);

            if (result)
            {
                await InvalidateProgramCache();
            }

            return result;
        }

        public async Task<bool> Delete(long id)
        {
            var program = await _programRepo.GetById(id);

            if (program == null)
            {
                throw new KeyNotFoundException("Program not found.");
            }

            if (await _programRepo.IsUsed(id))
            {
                throw new InvalidOperationException(
                    "This program cannot be deleted because it is already in use.");
            }

            bool result = await _programRepo.Delete(id);

            if (result)
            {
                await InvalidateProgramCache();
            }

            return result;
        }

        private async Task InvalidateProgramCache()
        {
            await _cache.RemoveAsync(ProgramListCacheKey);
        }
    }
}
