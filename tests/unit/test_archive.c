/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Unit tests of the ar reader: GNU short and long names, BSD names
*/

#include <stdio.h>
#include <string.h>
#include "archive.h"
#include "fixtures.h"

static size_t add_member(uint8_t *out, const char *name, const char *data)
{
    size_t size = strlen(data);
    char header[128];

    snprintf(header, sizeof(header), "%-16s%-12s%-6s%-6s%-8s%-10zu`\n",
        name, "0", "0", "0", "644", size);
    memcpy(out, header, 60);
    memcpy(out + 60, data, size);
    if (size % 2 != 0)
        out[60 + size++] = '\n';
    return 60 + size;
}

Test(archive, reads_every_kind_of_member_name)
{
    uint8_t data[1024];
    size_t size = 8;
    archive_t archive;
    archive_member_t member;

    memcpy(data, "!<arch>\n", 8);
    size += add_member(data + size, "/", "symbol index");
    size += add_member(data + size, "//", "a_rather_long_member_name.o/\n");
    size += add_member(data + size, "short.o/", "abc");
    size += add_member(data + size, "/0", "long");
    size += add_member(data + size, "#1/6", "bsd.o!body");
    archive_open(&archive, data, size);
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_MEMBER);
    cr_assert_str_eq(member.name, "short.o");
    cr_assert_eq(member.size, 3);
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_MEMBER);
    cr_assert_str_eq(member.name, "a_rather_long_member_name.o");
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_MEMBER);
    cr_assert_str_eq(member.name, "bsd.o!");
    cr_assert_eq(member.size, 4);
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_END);
}

Test(archive, refuses_a_member_larger_than_the_file)
{
    uint8_t data[256];
    size_t size = 8;
    archive_t archive;
    archive_member_t member;

    memcpy(data, "!<arch>\n", 8);
    size += add_member(data + size, "a.o/", "abcd");
    memcpy(data + 8 + 48, "999       ", 10);
    archive_open(&archive, data, size);
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_MALFORMED);
}

Test(archive, reads_the_test_library)
{
    file_buffer_t buffer = load_fixture(FIXTURE("libgreet.a"));
    archive_t archive;
    archive_member_t member;

    cr_assert(is_archive(buffer.data, buffer.size));
    archive_open(&archive, buffer.data, buffer.size);
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_MEMBER);
    cr_assert_str_eq(member.name, "greet.o");
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_MEMBER);
    cr_assert_str_eq(member.name, "farewell.o");
    cr_assert_eq(archive_next(&archive, &member), ARCHIVE_END);
    file_buffer_free(&buffer);
}
