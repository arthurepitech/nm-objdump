/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** Unit tests of the ELF reader: what is accepted, what is refused
*/

#include <string.h>
#include "elf_reader.h"
#include "fixtures.h"

Test(range_fits, rejects_ranges_that_overflow)
{
    cr_assert(range_fits(0, 10, 10));
    cr_assert(range_fits(10, 0, 10));
    cr_assert_not(range_fits(11, 0, 10));
    cr_assert_not(range_fits(4, 7, 10));
    cr_assert_not(range_fits(UINT64_MAX, 2, 10));
    cr_assert_not(range_fits(2, UINT64_MAX, 10));
}

Test(elf_open, reads_a_64_bit_executable)
{
    file_buffer_t buffer = load_fixture(FIXTURE("hello"));
    elf_file_t elf;

    cr_assert(elf_open(&elf, buffer.data, buffer.size));
    cr_assert(elf.is_64);
    cr_assert_eq(elf.header.type, ET_DYN);
    cr_assert_eq(elf.header.machine, EM_X86_64);
    cr_assert_gt(elf.header.shnum, 0);
    file_buffer_free(&buffer);
}

Test(elf_open, reads_a_32_bit_object)
{
    file_buffer_t buffer = load_fixture(FIXTURE("greet32.o"));
    elf_file_t elf;

    cr_assert(elf_open(&elf, buffer.data, buffer.size));
    cr_assert_not(elf.is_64);
    cr_assert_eq(elf.header.type, ET_REL);
    cr_assert_eq(elf.header.machine, EM_386);
    file_buffer_free(&buffer);
}

Test(elf_open, refuses_text_and_truncated_headers)
{
    const uint8_t text[] = "plain text";
    file_buffer_t buffer = load_fixture(FIXTURE("hello"));
    elf_file_t elf;

    cr_assert_not(elf_open(&elf, text, sizeof(text)));
    cr_assert_not(elf_open(&elf, buffer.data, 4));
    cr_assert_not(elf_open(&elf, buffer.data, 60));
    file_buffer_free(&buffer);
}

Test(elf_open, refuses_big_endian_and_unknown_classes)
{
    file_buffer_t buffer = load_fixture(FIXTURE("hello"));
    elf_file_t elf;

    buffer.data[5] = 2;
    cr_assert_not(elf_open(&elf, buffer.data, buffer.size));
    buffer.data[5] = 1;
    buffer.data[4] = 3;
    cr_assert_not(elf_open(&elf, buffer.data, buffer.size));
    file_buffer_free(&buffer);
}

Test(elf_open, refuses_a_section_past_the_end_of_the_file)
{
    file_buffer_t buffer = load_fixture(FIXTURE("greet.o"));
    elf_file_t elf;
    elf_section_t section;

    cr_assert(elf_open(&elf, buffer.data, buffer.size));
    cr_assert(elf_section(&elf, 1, &section));
    memset(buffer.data + elf.header.shoff + 64 + 32, 0xff, 8);
    cr_assert_not(elf_open(&elf, buffer.data, buffer.size));
    file_buffer_free(&buffer);
}

Test(elf_string, never_reads_outside_the_table)
{
    file_buffer_t buffer = load_fixture(FIXTURE("greet.o"));
    elf_file_t elf;
    elf_section_t names;

    cr_assert(elf_open(&elf, buffer.data, buffer.size));
    cr_assert(elf_section(&elf, elf.header.shstrndx, &names));
    cr_assert_null(elf_string(&elf, elf.header.shstrndx,
        (uint32_t)names.size));
    cr_assert_null(elf_string(&elf, 0, 0));
    cr_assert_not_null(elf_string(&elf, elf.header.shstrndx, 0));
    file_buffer_free(&buffer);
}
