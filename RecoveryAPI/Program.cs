using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using RecoveryAPI.Managers;
using RecoveryAPI.Models;

var builder = WebApplication.CreateBuilder(args);

var authOptions = new AuthOptions(builder.Configuration);
builder.Services.AddSingleton(authOptions);

var connectionString = builder.Configuration.GetConnectionString("RecoveryAPIContext")
    ?? throw new InvalidOperationException("Connection string 'RecoveryAPIContext' not found.");

builder.Services.AddDbContext<RecoveryAPIContext>(options => options.UseSqlite(connectionString));

builder.Services.AddScoped<ServiceManager>();
builder.Services.AddScoped<ServiceDependencyManager>();
builder.Services.AddScoped<RecoverySessionManager>();
builder.Services.AddScoped<RecoverySessionServiceManager>();
builder.Services.AddScoped<RecoveryAttemptManager>();
builder.Services.AddScoped<ReportManager>();
builder.Services.AddScoped<AuthManager>();

builder.Services.AddControllers();
builder.Services.AddOpenApi();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = authOptions.Issuer,

            ValidateAudience = true,
            ValidAudience = authOptions.Audience,

            ValidateIssuerSigningKey = true,
            IssuerSigningKey = authOptions.SigningKey,

            ValidateLifetime = true,
            RequireExpirationTime = true,
            RequireSignedTokens = true,
            ValidAlgorithms = new[] { SecurityAlgorithms.HmacSha256 },
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseRouting();
app.UseCors("Frontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();