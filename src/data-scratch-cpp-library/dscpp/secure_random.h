#pragma once

#include <array>
#include <cstdint>
#include <random>

// ChaCha20-based cryptographically secure pseudorandom number generator.
// Satisfies the UniformRandomBitGenerator requirements used by the standard
// distributions, while avoiding non-cryptographic engines such as std::mt19937.
class SecureRandom {
public:
    using result_type = std::uint32_t;

    static constexpr result_type min() noexcept { return 0; }
    static constexpr result_type max() noexcept { return 0xFFFFFFFFu; }

    SecureRandom() {
        std::random_device rd;
        for (auto& word : key_) word = static_cast<std::uint32_t>(rd());
        counter_ = static_cast<std::uint32_t>(rd());
        nonce_[0] = static_cast<std::uint32_t>(rd());
        nonce_[1] = static_cast<std::uint32_t>(rd());
        nonce_[2] = static_cast<std::uint32_t>(rd());
    }

    explicit SecureRandom(std::uint64_t seed_value) {
        seed(seed_value);
    }

    void seed(std::uint64_t seed_value) {
        std::uint64_t state = seed_value;
        auto next = [&state]() {
            state += 0x9E3779B97F4A7C15ULL;
            std::uint64_t z = state;
            z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
            z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
            return z ^ (z >> 31);
        };
        for (std::size_t i = 0; i < 4; ++i) {
            const std::uint64_t value = next();
            key_[2 * i] = static_cast<std::uint32_t>(value);
            key_[2 * i + 1] = static_cast<std::uint32_t>(value >> 32);
        }
        const std::uint64_t counter_seed = next();
        counter_ = static_cast<std::uint32_t>(counter_seed);
        const std::uint64_t nonce_seed = next();
        nonce_[0] = static_cast<std::uint32_t>(nonce_seed);
        nonce_[1] = static_cast<std::uint32_t>(nonce_seed >> 32);
        nonce_[2] = static_cast<std::uint32_t>(next());
        index_ = block_.size();
    }

    result_type operator()() {
        if (index_ >= block_.size()) {
            refill();
        }
        return block_[index_++];
    }

private:
    std::array<std::uint32_t, 8> key_{};
    std::uint32_t counter_ = 0;
    std::array<std::uint32_t, 3> nonce_{};
    std::array<std::uint32_t, 16> block_{};
    std::size_t index_ = 16;

    static std::uint32_t rotl(std::uint32_t value, int shift) noexcept {
        return (value << shift) | (value >> (32 - shift));
    }

    static void quarter_round(std::uint32_t& a, std::uint32_t& b,
                              std::uint32_t& c, std::uint32_t& d) noexcept {
        a += b; d ^= a; d = rotl(d, 16);
        c += d; b ^= c; b = rotl(b, 12);
        a += b; d ^= a; d = rotl(d, 8);
        c += d; b ^= c; b = rotl(b, 7);
    }

    void refill() {
        static constexpr std::array<std::uint32_t, 4> constants = {
            0x61707865u, 0x3320646eu, 0x79622d32u, 0x6b206574u
        };
        std::array<std::uint32_t, 16> state{};
        state[0] = constants[0];
        state[1] = constants[1];
        state[2] = constants[2];
        state[3] = constants[3];
        for (std::size_t i = 0; i < key_.size(); ++i) {
            state[4 + i] = key_[i];
        }
        state[12] = counter_++;
        state[13] = nonce_[0];
        state[14] = nonce_[1];
        state[15] = nonce_[2];

        block_ = state;
        for (int i = 0; i < 10; ++i) {
            quarter_round(block_[0], block_[4], block_[8], block_[12]);
            quarter_round(block_[1], block_[5], block_[9], block_[13]);
            quarter_round(block_[2], block_[6], block_[10], block_[14]);
            quarter_round(block_[3], block_[7], block_[11], block_[15]);
            quarter_round(block_[0], block_[5], block_[10], block_[15]);
            quarter_round(block_[1], block_[6], block_[11], block_[12]);
            quarter_round(block_[2], block_[7], block_[8], block_[13]);
            quarter_round(block_[3], block_[4], block_[9], block_[14]);
        }
        for (std::size_t i = 0; i < block_.size(); ++i) {
            block_[i] += state[i];
        }
        index_ = 0;
    }
};
