
using BLL.DTOs;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.Extensions.Caching.Distributed;
using System.Text.Json;

namespace BLL.Services
{
    public class BranchService
    {
        private readonly IBranchRepo _branchRepo;
        private readonly IDistributedCache _cache;

        private const string BranchListCacheKey = "branches:all:v1";

        public BranchService(
            IBranchRepo branchRepo,
            IDistributedCache cache)
        {
            _branchRepo = branchRepo;
            _cache = cache;
        }

        public async Task<List<BranchDTO>> GetAll()
        {
            var cachedBranches = await _cache.GetStringAsync(
                BranchListCacheKey);

            if (!string.IsNullOrEmpty(cachedBranches))
            {
                var branchesFromCache =
                    JsonSerializer.Deserialize<List<BranchDTO>>(cachedBranches);

                if (branchesFromCache != null)
                {
                    return branchesFromCache;
                }
            }

            var branches = await _branchRepo.GetAll();

            var branchDTOs = branches.Select(branch => new BranchDTO
            {
                BranchId = branch.Id,
                BranchName = branch.Name,
                BranchCode = branch.Code,
                IsActive = branch.IsActive
            }).ToList();

            var serializedBranches = JsonSerializer.Serialize(branchDTOs);

            var cacheOptions = new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10)
            };

            await _cache.SetStringAsync(
                BranchListCacheKey,
                serializedBranches,
                cacheOptions);

            return branchDTOs;
        }

        public async Task<BranchDTO> GetById(long id)
        {
            var branch = await _branchRepo.GetById(id);

            if (branch == null)
            {
                return null;
            }

            return new BranchDTO
            {
                BranchId = branch.Id,
                BranchName = branch.Name,
                BranchCode = branch.Code,
                IsActive = branch.IsActive
            };
        }

        public async Task<bool> Add(BranchDTO branchDTO)
        {
            string branchCode = branchDTO.BranchCode.Trim();

            if (await _branchRepo.IsCodeExists(branchCode))
            {
                throw new InvalidOperationException(
                    "A branch with this code already exists.");
            }

            var branch = new Branch
            {
                Name = branchDTO.BranchName.Trim(),
                Code = branchCode,
                IsActive = branchDTO.IsActive
            };

            bool result = await _branchRepo.Add(branch);

            if (result)
            {
                await InvalidateBranchCache();
            }

            return result;
        }

        private async Task InvalidateBranchCache()
        {
            await _cache.RemoveAsync(BranchListCacheKey);
        }
    }
}
