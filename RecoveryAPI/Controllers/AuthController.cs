using Microsoft.AspNetCore.Mvc;
using RecoveryAPI.Dtos;
using RecoveryAPI.Models;
using RecoveryAPI.Managers;

namespace RecoveryAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly AuthManager _authManager;
        private readonly AuthOptions _authOptions;

        public AuthController(AuthManager authManager, AuthOptions authOptions)
        {
            _authManager = authManager;
            _authOptions = authOptions;
        }

        [HttpPost]
        public ActionResult<TokenDto> GetToken([FromBody] LoginData loginData)
        {
            var user = _authManager.Authenticate(loginData.Login, loginData.Password);

            if (user == null)
            {
                return Unauthorized(new ErrorDto { Message = "Неверный логин или пароль." });
            }

            return Ok(_authOptions.GenerateToken(user.Login, user.IsAdmin));
        }
    }
}