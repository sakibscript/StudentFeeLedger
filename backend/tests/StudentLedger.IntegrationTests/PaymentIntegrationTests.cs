
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace StudentLedger.IntegrationTests;

public class PaymentIntegrationTests
{
    [Fact]
    public async Task CreatePayment_ShouldAppearInStudentPaymentHistory()
    {
        // API must be running on localhost:8080.
        using var client = new HttpClient
        {
            BaseAddress = new Uri("http://localhost:5271")
        };

        // Use an existing student ID with at least 10 taka due.
        long studentId = 1;

        var paymentRequest = new
        {
            amount = 10,
            paymentMethod = "Cash"
        };

        // Step 1: Create payment.
        var createResponse = await client.PostAsJsonAsync(
            $"/api/students/{studentId}/payments",
            paymentRequest);

        Assert.True(
            createResponse.IsSuccessStatusCode,
            $"Payment creation failed. Status: {createResponse.StatusCode}. " +
            $"Response: {await createResponse.Content.ReadAsStringAsync()}");

        // Step 2: Get payment history.
        var historyResponse = await client.GetAsync(
            $"/api/students/{studentId}/payments");

        Assert.Equal(HttpStatusCode.OK, historyResponse.StatusCode);

        var historyJson = await historyResponse.Content.ReadAsStringAsync();

        using var document = JsonDocument.Parse(historyJson);
        var payments = document.RootElement;

        Assert.Equal(JsonValueKind.Array, payments.ValueKind);

        // Step 3: Verify the newly created payment.
        Assert.Contains(
            payments.EnumerateArray(),
            payment =>
                payment.GetProperty("amount").GetDecimal() == 10m &&
                payment.GetProperty("paymentMethod").GetString() == "Cash");
    }
}
