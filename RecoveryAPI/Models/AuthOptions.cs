using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using RecoveryAPI.Dtos;

namespace RecoveryAPI.Models
{
    public class AuthOptions
    {
        public string Issuer => "Ilya";
        public string Audience => "APIclients";
        public int LifetimeInMinutes => 15;
        public SecurityKey SigningKey { get; }

        public AuthOptions(IConfiguration configuration)
        {
            var key = configuration["Jwt:Key"]?? throw new InvalidOperationException("Не настроен ключ Jwt:Key.");

            var keyBytes = Convert.FromBase64String(key);

            if (keyBytes.Length < 32)
            {
                throw new InvalidOperationException("Ключ Jwt:Key должен содержать не менее 32 байт.");
            }

            SigningKey = new SymmetricSecurityKey(keyBytes);
        }

        internal TokenDto GenerateToken(string login, bool is_admin = false)
        {
            var now = DateTime.UtcNow;
            var claims = new List<Claim>
            {
                new Claim(ClaimsIdentity.DefaultNameClaimType, login),
                new Claim(ClaimsIdentity.DefaultRoleClaimType, is_admin ? "admin" : "guest")
            };

            ClaimsIdentity identity = new ClaimsIdentity(claims, "Token", ClaimsIdentity.DefaultNameClaimType, ClaimsIdentity.DefaultRoleClaimType);

            // создаем JWT-токен
            var jwt = new JwtSecurityToken(
                issuer: Issuer,
                audience: Audience,
                notBefore: now,
                expires: now.AddMinutes(LifetimeInMinutes),
                claims: identity.Claims,
                signingCredentials: new SigningCredentials(SigningKey, SecurityAlgorithms.HmacSha256));

            var encodedJwt = new JwtSecurityTokenHandler().WriteToken(jwt);

            return new TokenDto
            {
                Token = encodedJwt,
                Login = login,
                Role = is_admin ? "admin" : "guest",
                ExpiresAt = jwt.ValidTo
            };
        }
    }
}
