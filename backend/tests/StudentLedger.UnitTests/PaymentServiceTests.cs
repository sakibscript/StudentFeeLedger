
using BLL.DTOs;
using BLL.Services;
using DAL.Entities;
using DAL.Interfaces;
using Moq;

namespace StudentLedger.UnitTests;

public class PaymentServiceTests
{
    private readonly Mock<IPaymentRepo> _paymentRepo;
    private readonly PaymentService _service;

    public PaymentServiceTests()
    {
        _paymentRepo = new Mock<IPaymentRepo>();
        _service = new PaymentService(_paymentRepo.Object);
    }

    private static Payment CreateSamplePayment()
    {
        return new Payment
        {
            Id = 1,
            StudentId = 10,
            BranchId = 2,
            ReceiptNumber = "0000000001",
            Amount = 1000,
            ReceivedAt = DateTime.UtcNow,
            CreatedAt = DateTime.UtcNow,
            PaymentMethod = "Cash"
        };
    }

    // 1. Cash Payment

    [Fact]
    public async Task CreateAsync_ShouldCreateCashPaymentSuccessfully()
    {
        var payment = CreateSamplePayment();

        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .ReturnsAsync(payment);

        var result = await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cash"
        });

        Assert.Equal(1, result.PaymentId);
        Assert.Equal(10, result.StudentId);
        Assert.Equal(1000, result.Amount);
        Assert.Equal("Cash", result.PaymentMethod);
        Assert.Equal("0000000001", result.ReceiptNumber);
    }


    [Fact]
    public async Task CreateAsync_ShouldConvertDhakaUnspecifiedReceivedAtToUtc()
    {
        Payment? captured = null;
        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .Callback<long, Payment>((_, payment) => captured = payment)
            .ReturnsAsync((long _, Payment payment) => payment);

        await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cash",
            ReceivedAt = new DateTime(2026, 12, 11, 0, 0, 0, DateTimeKind.Unspecified)
        });

        Assert.NotNull(captured);
        Assert.Equal(DateTimeKind.Utc, captured!.ReceivedAt.Kind);
        Assert.Equal(new DateTime(2026, 12, 10, 18, 0, 0, DateTimeKind.Utc), captured.ReceivedAt);
    }

    // 2. Cheque Payment

    [Fact]
    public async Task CreateAsync_ShouldCreateChequePaymentSuccessfully()
    {
        var payment = CreateSamplePayment();
        payment.PaymentMethod = "Cheque";
        payment.ChequeNumber = "CHQ-100";
        payment.BankName = "ABC Bank";
        payment.ChequeDate = DateTime.UtcNow.Date;
        payment.ChequeStatus = "Pending";

        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .ReturnsAsync(payment);

        var result = await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cheque",
            ChequeNumber = " CHQ-100 ",
            BankName = " ABC Bank ",
            ChequeDate = DateTime.UtcNow.Date
        });

        Assert.Equal("Cheque", result.PaymentMethod);
        Assert.Equal("CHQ-100", result.ChequeNumber);
        Assert.Equal("ABC Bank", result.BankName);
        Assert.Equal("Pending", result.ChequeStatus);
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectChequeWithoutChequeNumber()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cheque",
            BankName = "ABC Bank",
            ChequeDate = DateTime.UtcNow.Date
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectChequeWithoutBankName()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cheque",
            ChequeNumber = "CHQ-100",
            ChequeDate = DateTime.UtcNow.Date
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectChequeWithoutChequeDate()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cheque",
            ChequeNumber = "CHQ-100",
            BankName = "ABC Bank"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    // 3. Bank Transfer

    [Fact]
    public async Task CreateAsync_ShouldCreateBankTransferSuccessfully()
    {
        var payment = CreateSamplePayment();
        payment.PaymentMethod = "BankTransfer";
        payment.BankName = "ABC Bank";
        payment.TransactionId = "TXN-100";

        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .ReturnsAsync(payment);

        var result = await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 1500,
            PaymentMethod = "BankTransfer",
            BankName = "ABC Bank",
            TransactionId = "TXN-100"
        });

        Assert.Equal("BankTransfer", result.PaymentMethod);
        Assert.Equal("ABC Bank", result.BankName);
        Assert.Equal("TXN-100", result.TransactionId);
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectBankTransferWithoutBankName()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "BankTransfer",
            TransactionId = "TXN-100"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectBankTransferWithoutTransactionId()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "BankTransfer",
            BankName = "ABC Bank"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    // 4. Mobile Banking

    [Fact]
    public async Task CreateAsync_ShouldCreateMobileBankingPaymentSuccessfully()
    {
        var payment = CreateSamplePayment();
        payment.PaymentMethod = "MobileBanking";
        payment.ProviderName = "bKash";
        payment.TransactionId = "TXN-200";
        payment.SenderMobileNumber = "01712345678";

        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .ReturnsAsync(payment);

        var result = await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 500,
            PaymentMethod = "MobileBanking",
            ProviderName = "bKash",
            TransactionId = "TXN-200",
            SenderMobileNumber = "01712345678"
        });

        Assert.Equal("MobileBanking", result.PaymentMethod);
        Assert.Equal("bKash", result.ProviderName);
        Assert.Equal("TXN-200", result.TransactionId);
        Assert.Equal("01712345678", result.SenderMobileNumber);
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectMobileBankingWithoutProvider()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 500,
            PaymentMethod = "MobileBanking",
            TransactionId = "TXN-200",
            SenderMobileNumber = "01712345678"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectMobileBankingWithoutTransactionId()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 500,
            PaymentMethod = "MobileBanking",
            ProviderName = "bKash",
            SenderMobileNumber = "01712345678"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectMobileBankingWithoutSenderMobile()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 500,
            PaymentMethod = "MobileBanking",
            ProviderName = "bKash",
            TransactionId = "TXN-200"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    // 5. Common Payment Validations

    [Fact]
    public async Task CreateAsync_ShouldRejectInvalidStudentId()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cash"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(0, dto));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-100)]
    [InlineData(100.50)]
    public async Task CreateAsync_ShouldRejectInvalidPaymentAmount(decimal amount)
    {
        var dto = new CreatePaymentDTO
        {
            Amount = amount,
            PaymentMethod = "Cash"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectInvalidPaymentMethod()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Bitcoin"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldAcceptPaymentMethodIgnoringCase()
    {
        var payment = CreateSamplePayment();

        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .ReturnsAsync(payment);

        await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "cash"
        });

        _paymentRepo.Verify(x =>
            x.CreateAsync(10, It.Is<Payment>(p =>
                p.PaymentMethod == "Cash")), Times.Once);
    }

    [Fact]
    public async Task CreateAsync_ShouldRejectFutureReceivedAt()
    {
        var dto = new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cash",
            ReceivedAt = DateTime.UtcNow.AddDays(2)
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.CreateAsync(10, dto));
    }

    [Fact]
    public async Task CreateAsync_ShouldRemoveOptionalFieldsForCashPayment()
    {
        var payment = CreateSamplePayment();

        _paymentRepo
            .Setup(x => x.CreateAsync(10, It.IsAny<Payment>()))
            .ReturnsAsync(payment);

        await _service.CreateAsync(10, new CreatePaymentDTO
        {
            Amount = 1000,
            PaymentMethod = "Cash",
            ChequeNumber = "CHQ-100",
            BankName = "ABC Bank",
            TransactionId = "TXN-100",
            ProviderName = "bKash",
            SenderMobileNumber = "01712345678"
        });

        _paymentRepo.Verify(x =>
            x.CreateAsync(10, It.Is<Payment>(p =>
                p.ChequeNumber == null &&
                p.BankName == null &&
                p.TransactionId == null &&
                p.ProviderName == null &&
                p.SenderMobileNumber == null)), Times.Once);
    }

    // 6. Student Payment History

    [Fact]
    public async Task GetStudentPaymentsAsync_ShouldReturnPaymentHistory()
    {
        var payments = new List<Payment>
        {
            CreateSamplePayment(),
            new Payment
            {
                Id = 2,
                StudentId = 10,
                BranchId = 2,
                ReceiptNumber = "0000000002",
                Amount = 500,
                PaymentMethod = "Cash",
                ReceivedAt = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow
            }
        };

        _paymentRepo
            .Setup(x => x.GetByStudentAsync(10))
            .ReturnsAsync(payments);

        var result = await _service.GetStudentPaymentsAsync(10);

        Assert.Equal(2, result.Count);
        Assert.Equal(1000, result[0].Amount);
        Assert.Equal(500, result[1].Amount);
    }

    [Fact]
    public async Task GetStudentPaymentsAsync_ShouldReturnEmptyListWhenNoPayments()
    {
        _paymentRepo
            .Setup(x => x.GetByStudentAsync(10))
            .ReturnsAsync(new List<Payment>());

        var result = await _service.GetStudentPaymentsAsync(10);

        Assert.Empty(result);
    }

    [Fact]
    public async Task GetStudentPaymentsAsync_ShouldMapReversedStatus()
    {
        var payment = CreateSamplePayment();
        payment.Reversal = new PaymentReversal
        {
            Id = 1,
            PaymentId = payment.Id,
            ReversedAt = DateTime.UtcNow,
            Reason = "Incorrect payment"
        };

        _paymentRepo
            .Setup(x => x.GetByStudentAsync(10))
            .ReturnsAsync(new List<Payment> { payment });

        var result = await _service.GetStudentPaymentsAsync(10);

        Assert.True(result[0].IsReversed);
    }

    // 7. Due Balance

    [Fact]
    public async Task GetDueBalanceAsync_ShouldReturnDueBalance()
    {
        _paymentRepo
            .Setup(x => x.GetDueBalanceAsync(10))
            .ReturnsAsync(2500m);

        var result = await _service.GetDueBalanceAsync(10);

        Assert.Equal(2500m, result);
    }

    // 8. Cheque Status

    [Theory]
    [InlineData("Cleared", "Cleared")]
    [InlineData("cleared", "Cleared")]
    [InlineData("Bounced", "Bounced")]
    [InlineData("bounced", "Bounced")]
    public async Task UpdateChequeStatusAsync_ShouldUpdateValidStatus(
        string inputStatus, string expectedStatus)
    {
        var payment = CreateSamplePayment();
        payment.PaymentMethod = "Cheque";
        payment.ChequeStatus = expectedStatus;

        _paymentRepo
            .Setup(x => x.UpdateChequeStatusAsync(
                1, expectedStatus, It.IsAny<DateTime>()))
            .ReturnsAsync(payment);

        var result = await _service.UpdateChequeStatusAsync(1,
            new ChequeStatusUpdateDTO { Status = inputStatus });

        Assert.Equal(expectedStatus, result.ChequeStatus);
    }

    [Fact]
    public async Task UpdateChequeStatusAsync_ShouldRejectInvalidStatus()
    {
        var dto = new ChequeStatusUpdateDTO
        {
            Status = "Pending"
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.UpdateChequeStatusAsync(1, dto));
    }

    // 9. Payment Reversal

    [Fact]
    public async Task ReverseAsync_ShouldReversePaymentSuccessfully()
    {
        var payment = CreateSamplePayment();

        var reversal = new PaymentReversal
        {
            Id = 1,
            PaymentId = payment.Id,
            ReversedAt = DateTime.UtcNow,
            Reason = "Incorrect payment",
            Payment = payment
        };

        _paymentRepo
            .Setup(x => x.ReverseAsync(
                1, "Incorrect payment", It.IsAny<DateTime>()))
            .ReturnsAsync(reversal);

        var result = await _service.ReverseAsync(1,
            new CreatePaymentReversalDTO
            {
                Reason = " Incorrect payment "
            });

        Assert.Equal(1, result.ReversalId);
        Assert.Equal(1, result.PaymentId);
        Assert.Equal("0000000001", result.ReceiptNumber);
        Assert.Equal(1000, result.Amount);
        Assert.Equal("Incorrect payment", result.Reason);
    }

    [Theory]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("   ")]
    public async Task ReverseAsync_ShouldRejectEmptyReason(string reason)
    {
        var dto = new CreatePaymentReversalDTO
        {
            Reason = reason
        };

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.ReverseAsync(1, dto));
    }

    [Fact]
    public async Task ReverseAsync_ShouldHandleMissingPaymentNavigation()
    {
        var reversal = new PaymentReversal
        {
            Id = 1,
            PaymentId = 1,
            ReversedAt = DateTime.UtcNow,
            Reason = "Incorrect payment",
            Payment = null!
        };

        _paymentRepo
            .Setup(x => x.ReverseAsync(
                1, "Incorrect payment", It.IsAny<DateTime>()))
            .ReturnsAsync(reversal);

        var result = await _service.ReverseAsync(1,
            new CreatePaymentReversalDTO
            {
                Reason = "Incorrect payment"
            });

        Assert.Equal(string.Empty, result.ReceiptNumber);
        Assert.Equal(0m, result.Amount);
    }
}
