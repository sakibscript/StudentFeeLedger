using BLL.DTOs;
using BLL.Services;
using Microsoft.AspNetCore.Mvc;

namespace StudentLedger.Controllers;

[ApiController]
[Route("api")]
public class PaymentController : ControllerBase
{
    private readonly PaymentService _paymentService;

    public PaymentController(PaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    // GET: api/students/1/payments
    [HttpGet("students/{studentId:long}/payments")]
    public async Task<IActionResult> GetStudentPayments(long studentId)
    {
        try
        {
            return Ok(await _paymentService.GetStudentPaymentsAsync(studentId));
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Student not found." });
        }
    }

    // GET: api/students/1/due
    [HttpGet("students/{studentId:long}/due")]
    public async Task<IActionResult> GetDueBalance(long studentId)
    {
        try
        {
            decimal due = await _paymentService.GetDueBalanceAsync(studentId);
            return Ok(new { studentId, dueBalance = due });
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Student not found." });
        }
    }

    // POST: api/students/1/payments
    [HttpPost("students/{studentId:long}/payments")]
    public async Task<IActionResult> CreatePayment(
        long studentId,
        [FromBody] CreatePaymentDTO dto)
    {
        try
        {
            var payment = await _paymentService.CreateAsync(studentId, dto);
            return StatusCode(201, payment);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Student not found." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return UnprocessableEntity(new { message = ex.Message });
        }
    }

    // PATCH: api/payments/1/cheque-status
    [HttpPatch("payments/{paymentId:long}/cheque-status")]
    public async Task<IActionResult> UpdateChequeStatus(
        long paymentId,
        [FromBody] ChequeStatusUpdateDTO dto)
    {
        try
        {
            var payment = await _paymentService.UpdateChequeStatusAsync(paymentId, dto);
            return Ok(payment);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Payment not found." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return UnprocessableEntity(new { message = ex.Message });
        }
    }

    // POST: api/payments/1/reversal
    [HttpPost("payments/{paymentId:long}/reversal")]
    public async Task<IActionResult> ReversePayment(
        long paymentId,
        [FromBody] CreatePaymentReversalDTO dto)
    {
        try
        {
            var reversal = await _paymentService.ReverseAsync(paymentId, dto);
            return StatusCode(201, reversal);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Payment not found." });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            if (ex.Message.Contains("already", StringComparison.OrdinalIgnoreCase))
                return Conflict(new { message = ex.Message });

            return UnprocessableEntity(new { message = ex.Message });
        }
    }
}
