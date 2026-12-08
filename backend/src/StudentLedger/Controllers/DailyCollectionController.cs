using BLL.Services;
using Microsoft.AspNetCore.Mvc;
using System.Globalization;

namespace StudentLedger.Controllers;

[ApiController]
[Route("api/branches/{branchId:long}/collections")]
public class DailyCollectionController : ControllerBase
{
    private readonly DailyCollectionService _dailyCollectionService;

    public DailyCollectionController(DailyCollectionService dailyCollectionService)
    {
        _dailyCollectionService = dailyCollectionService;
    }

    [HttpGet]
    public async Task<IActionResult> GetDailyCollection(
        long branchId,
        [FromQuery] string date)
    {
        if (branchId <= 0)
        {
            return BadRequest(new
            {
                message = "A valid branch ID is required."
            });
        }

        if (!DateOnly.TryParseExact(
            date,
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var collectionDate))
        {
            return BadRequest(new
            {
                message = "Date must be in yyyy-MM-dd format."
            });
        }

        try
        {
            var result = await _dailyCollectionService.GetDailyCollection(
                branchId, collectionDate);

            if (result == null)
            {
                return NotFound(new
                {
                    message = "Branch was not found."
                });
            }

            return Ok(result);
        }
        catch (Exception)
        {
            return StatusCode(500, new
            {
                message = "Unable to retrieve daily collection at this time."
            });
        }
    }
}
