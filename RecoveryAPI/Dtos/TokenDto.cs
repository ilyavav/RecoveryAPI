namespace RecoveryAPI.Dtos
{
    public class TokenDto
    {
        public string Token { get; set; } = string.Empty;
        public string Login { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
    }
}
