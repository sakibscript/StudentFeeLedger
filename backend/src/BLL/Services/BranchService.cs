using System.Text.Json;
using BLL.DTOs;
using DAL.Entities;
using DAL.Interfaces;
using Microsoft.Extensions.Caching.Distributed;

namespace BLL.Services
{
    public class BranchService
    {
        private readonly IBranchRepo _branchRepo;
        private readonly IDistributedCache _cache;
        private const string BranchListCacheKey = "branches:all:v1";

        public BranchService(IBranchRepo branchRepo, IDistributedCache cache)
        {
            _branchRepo = branchRepo;
            _cache = cache;
        }

        public async Task<List<BranchDTO>> GetAll()
        {
            var cachedBranches = await _cache.GetStringAsync(BranchListCacheKey);
            if (!string.IsNullOrEmpty(cachedBranches))
            {
                var branchesFromCache = JsonSerializer.Deserialize<List<BranchDTO>>(cachedBranches);
                if (branchesFromCache != null) return branchesFromCache;
            }

            var branches = await _branchRepo.GetAll();
            var branchDTOs = branches.Select(ToDTO).ToList();

            await _cache.SetStringAsync(
                BranchListCacheKey,
                JsonSerializer.Serialize(branchDTOs),
                new DistributedCacheEntryOptions
                {
                    AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10)
                });

            return branchDTOs;
        }

        public async Task<BranchDTO?> GetById(long id)
        {
            var branch = await _branchRepo.GetById(id);
            return branch == null ? null : ToDTO(branch);
        }

        public async Task<bool> Add(BranchDTO branchDTO)
        {
            var branchCode = branchDTO.BranchCode.Trim();
            if (await _branchRepo.IsCodeExists(branchCode))
                throw new InvalidOperationException("A branch with this code already exists.");

            var branch = new Branch
            {
                Name = branchDTO.BranchName.Trim(),
                Code = branchCode,
                IsActive = branchDTO.IsActive
            };

            var result = await _branchRepo.Add(branch);
            if (result) await InvalidateBranchCache();
            return result;
        }

        public async Task<bool> Update(long id, BranchDTO branchDTO)
        {
            var existingBranch = await _branchRepo.GetById(id);
            if (existingBranch == null) return false;

            var branchCode = branchDTO.BranchCode.Trim();
            if (await _branchRepo.IsCodeExists(branchCode, id))
                throw new InvalidOperationException("A branch with this code already exists.");

            existingBranch.Name = branchDTO.BranchName.Trim();
            existingBranch.Code = branchCode;
            existingBranch.IsActive = branchDTO.IsActive;

            var result = await _branchRepo.Update(existingBranch);
            if (result) await InvalidateBranchCache();
            return result;
        }

        private static BranchDTO ToDTO(Branch branch) => new()
        {
            BranchId = branch.Id,
            BranchName = branch.Name,
            BranchCode = branch.Code,
            IsActive = branch.IsActive
        };

        private async Task InvalidateBranchCache()
        {
            await _cache.RemoveAsync(BranchListCacheKey);
        }
    }
}
