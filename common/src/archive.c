/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Iterates over the members of an ar archive (static library)
*/

#include <string.h>
#include "archive.h"
#include "elf_reader.h"

#define AR_MAGIC "!<arch>\n"
#define AR_MAGIC_SIZE 8
#define AR_HEADER_SIZE 60
#define AR_NAME_SIZE 16
#define AR_SIZE_OFFSET 48
#define AR_SIZE_WIDTH 10
#define AR_END_OFFSET 58

typedef enum member_kind_e {
    MEMBER_REGULAR,
    MEMBER_SKIPPED,
    MEMBER_INVALID
} member_kind_t;

bool is_archive(const uint8_t *data, size_t size)
{
    return size >= AR_MAGIC_SIZE && memcmp(data, AR_MAGIC, AR_MAGIC_SIZE) == 0;
}

void archive_open(archive_t *archive, const uint8_t *data, size_t size)
{
    archive->data = data;
    archive->size = size;
    archive->cursor = AR_MAGIC_SIZE;
    archive->long_names = NULL;
    archive->long_names_size = 0;
}

/* Header fields are ASCII numbers padded with spaces. */
static bool parse_decimal(const uint8_t *field, size_t width, uint64_t *out)
{
    size_t i = 0;

    *out = 0;
    for (; i < width && field[i] >= '0' && field[i] <= '9'; i++)
        *out = *out * 10 + (uint64_t)(field[i] - '0');
    if (i == 0)
        return false;
    for (; i < width; i++)
        if (field[i] != ' ')
            return false;
    return true;
}

static void copy_name(char *dest, const char *src, size_t length)
{
    if (length >= ARCHIVE_NAME_MAX)
        length = ARCHIVE_NAME_MAX - 1;
    memcpy(dest, src, length);
    dest[length] = '\0';
}

/* "/123": the name is at offset 123 of the "//" table, ended by "/\n". */
static member_kind_t long_name(const archive_t *archive, const char *raw,
    archive_member_t *member)
{
    uint64_t offset = 0;
    size_t length = 0;
    const char *start = NULL;

    if (!parse_decimal((const uint8_t *)raw + 1, AR_NAME_SIZE - 1, &offset)
        || archive->long_names == NULL
        || offset >= archive->long_names_size)
        return MEMBER_INVALID;
    start = archive->long_names + offset;
    while (offset + length < archive->long_names_size
        && start[length] != '\n' && start[length] != '\0')
        length++;
    if (length > 0 && start[length - 1] == '/')
        length--;
    copy_name(member->name, start, length);
    return MEMBER_REGULAR;
}

/* BSD "#1/12": the name takes the first 12 bytes of the member data. */
static member_kind_t bsd_name(const char *raw, archive_member_t *member)
{
    uint64_t length = 0;

    if (!parse_decimal((const uint8_t *)raw + 3, AR_NAME_SIZE - 3, &length)
        || length > member->size)
        return MEMBER_INVALID;
    copy_name(member->name, (const char *)member->data, (size_t)length);
    member->data += length;
    member->size -= (size_t)length;
    return MEMBER_REGULAR;
}

static member_kind_t short_name(const char *raw, archive_member_t *member)
{
    size_t length = 0;

    while (length < AR_NAME_SIZE && raw[length] != '/' && raw[length] != ' ')
        length++;
    copy_name(member->name, raw, length);
    return MEMBER_REGULAR;
}

static member_kind_t read_name(archive_t *archive, const char *raw,
    archive_member_t *member)
{
    if (memcmp(raw, "// ", 3) == 0) {
        archive->long_names = (const char *)member->data;
        archive->long_names_size = member->size;
        return MEMBER_SKIPPED;
    }
    if (memcmp(raw, "/ ", 2) == 0 || memcmp(raw, "/SYM64/", 7) == 0
        || memcmp(raw, "__.SYMDEF", 9) == 0)
        return MEMBER_SKIPPED;
    if (raw[0] == '/')
        return long_name(archive, raw, member);
    if (memcmp(raw, "#1/", 3) == 0)
        return bsd_name(raw, member);
    return short_name(raw, member);
}

archive_step_t archive_next(archive_t *archive, archive_member_t *member)
{
    const uint8_t *header = NULL;
    uint64_t size = 0;
    member_kind_t kind = MEMBER_SKIPPED;

    while (kind == MEMBER_SKIPPED) {
        if (archive->cursor >= archive->size)
            return ARCHIVE_END;
        if (!range_fits(archive->cursor, AR_HEADER_SIZE, archive->size))
            return ARCHIVE_MALFORMED;
        header = archive->data + archive->cursor;
        if (memcmp(header + AR_END_OFFSET, "`\n", 2) != 0
            || !parse_decimal(header + AR_SIZE_OFFSET, AR_SIZE_WIDTH, &size)
            || !range_fits(archive->cursor + AR_HEADER_SIZE, size,
                archive->size))
            return ARCHIVE_MALFORMED;
        member->data = header + AR_HEADER_SIZE;
        member->size = (size_t)size;
        archive->cursor += AR_HEADER_SIZE + (size_t)size + (size_t)(size % 2);
        kind = read_name(archive, (const char *)header, member);
    }
    return kind == MEMBER_REGULAR ? ARCHIVE_MEMBER : ARCHIVE_MALFORMED;
}
