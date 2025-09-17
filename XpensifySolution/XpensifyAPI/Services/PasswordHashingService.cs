using System;
using System.Security.Cryptography;

namespace ExpenseEaseAPI.Services
{
    public class PasswordHashingService
    {
        private const int SaltSize = 16; // 128 bit
        private const int KeySize = 32; // 256 bit
        private const int Iterations = 10000;
        private static readonly HashAlgorithmName HashAlgorithmName = HashAlgorithmName.SHA256;
        private const char Delimiter = ':';

        public static string HashPassword(string password)
        {
            var salt = RandomNumberGenerator.GetBytes(SaltSize);
            var hash = Rfc2898DeriveBytes.Pbkdf2(
                password,
                salt,
                Iterations,
                HashAlgorithmName,
                KeySize
            );

            return string.Join(
                Delimiter,
                Convert.ToBase64String(salt),
                Convert.ToBase64String(hash),
                Iterations,
                HashAlgorithmName
            );
        }

        public static bool VerifyPassword(string password, string hashString)
{
    if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(hashString))
        return false;

    try
    {
        var parts = hashString.Split(Delimiter);
        if (parts.Length != 4)
        {
            return false; // Invalid hash format
        }

        var salt = Convert.FromBase64String(parts[0]);
        var hash = Convert.FromBase64String(parts[1]);
        var iterations = int.Parse(parts[2]);
        var hashAlgorithmName = new HashAlgorithmName(parts[3]);

        var hashToCheck = Rfc2898DeriveBytes.Pbkdf2(
            password,
            salt,
            iterations,
            hashAlgorithmName,
            hash.Length
        );

        return CryptographicOperations.FixedTimeEquals(hash, hashToCheck);
    }
    catch
    {
        return false;
    }
}

    }
}