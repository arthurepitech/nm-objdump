/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Feeds damaged copies of every fixture to nm and objdump, in memory.
** Built with AddressSanitizer and UBSan: any out of bounds read, overflow
** or undefined behaviour aborts the run. The damage is deterministic.
*/

#define _POSIX_C_SOURCE 200809L

#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include "file_buffer.h"
#include "my_nm.h"
#include "my_objdump.h"

#define TRUNCATIONS 400
#define MUTATIONS 3000
#define HEADER_ZONE 64

static uint64_t random_state = 0x9e3779b97f4a7c15ULL;

/* xorshift64: same sequence on every machine, so a failure replays. */
static uint64_t next_random(void)
{
    random_state ^= random_state << 13;
    random_state ^= random_state >> 7;
    random_state ^= random_state << 17;
    return random_state;
}

static unsigned long run_both(const uint8_t *data, size_t size)
{
    objdump_options_t options = {true, true, NULL, 0};

    nm_buffer("sample", data, size, false);
    objdump_buffer("sample", data, size, &options);
    return 1;
}

static unsigned long truncate_all(const file_buffer_t *file)
{
    size_t step = file->size / TRUNCATIONS + 1;
    unsigned long cases = 0;

    for (size_t length = 0; length < file->size; length += step)
        cases += run_both(file->data, length);
    return cases;
}

/* Half of the damage lands in the ELF header, where the offsets live. */
static void damage(uint8_t *copy, size_t size)
{
    size_t flips = 1 + next_random() % 8;
    size_t zone = 0;

    for (size_t i = 0; i < flips; i++) {
        zone = (next_random() % 2 == 0 && size > HEADER_ZONE)
            ? HEADER_ZONE : size;
        copy[next_random() % zone] = (uint8_t)next_random();
    }
}

static unsigned long mutate_all(const file_buffer_t *file)
{
    uint8_t *copy = malloc(file->size);
    unsigned long cases = 0;

    if (copy == NULL || file->size == 0) {
        free(copy);
        return 0;
    }
    for (int i = 0; i < MUTATIONS; i++) {
        memcpy(copy, file->data, file->size);
        damage(copy, file->size);
        cases += run_both(copy, file->size);
    }
    free(copy);
    return cases;
}

int main(int argc, char **argv)
{
    file_buffer_t file;
    unsigned long cases = 0;
    FILE *report = fdopen(dup(STDOUT_FILENO), "w");

    if (report == NULL || freopen("/dev/null", "w", stdout) == NULL
        || freopen("/dev/null", "w", stderr) == NULL)
        return 1;
    for (int i = 1; i < argc; i++) {
        if (file_buffer_load(argv[i], &file) != LOAD_OK)
            continue;
        cases += truncate_all(&file) + mutate_all(&file);
        file_buffer_free(&file);
    }
    fprintf(report, "robustness: %lu damaged inputs, no crash\n", cases);
    fclose(report);
    return 0;
}
