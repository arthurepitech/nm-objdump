/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** -s: hexadecimal and ASCII dump of every section with contents
*/

#include <inttypes.h>
#include "my_objdump.h"

#define BYTES_PER_LINE 16
#define BYTES_PER_GROUP 4
#define MIN_ADDRESS_WIDTH 4

static bool links_to_symtab(const elf_file_t *elf, uint32_t link)
{
    elf_section_t target;

    return elf_section(elf, link, &target) && target.type == SHT_SYMTAB;
}

static bool is_symtab_strings(const elf_file_t *elf, uint32_t index)
{
    elf_section_t section;

    for (uint32_t i = 0; i < elf->header.shnum; i++)
        if (elf_section(elf, i, &section) && section.type == SHT_SYMTAB
            && section.link == index)
            return true;
    return false;
}

/*
** Like BFD: the symbol table, its strings, the section names and the
** relocations against .symtab are not sections of their own.
*/
static bool is_dumped(const elf_file_t *elf, uint32_t index,
    const elf_section_t *section)
{
    if (section->type == SHT_NULL || section->type == SHT_NOBITS
        || section->size == 0 || index == elf->header.shstrndx
        || section->type == SHT_SYMTAB)
        return false;
    if ((section->type == SHT_REL || section->type == SHT_RELA)
        && links_to_symtab(elf, section->link))
        return false;
    return !is_symtab_strings(elf, index);
}

static int hex_digits(uint64_t value)
{
    int digits = 1;

    while (value >= 16) {
        value /= 16;
        digits++;
    }
    return digits;
}

static void print_line(const uint8_t *data, uint64_t size, uint64_t offset)
{
    uint64_t index = 0;

    for (int i = 0; i < BYTES_PER_LINE; i++) {
        index = offset + (uint64_t)i;
        if (index < size)
            printf("%02x", data[index]);
        else
            printf("  ");
        if (i % BYTES_PER_GROUP == BYTES_PER_GROUP - 1)
            printf(" ");
    }
    printf(" ");
    for (int i = 0; i < BYTES_PER_LINE; i++) {
        index = offset + (uint64_t)i;
        if (index >= size)
            putchar(' ');
        else
            putchar(data[index] >= ' ' && data[index] <= '~'
                ? data[index] : '.');
    }
    putchar('\n');
}

static void print_section(const elf_file_t *elf, const elf_section_t *section)
{
    const uint8_t *data = elf_section_data(elf, section);
    uint64_t last = section->addr + section->size - 1;
    int width = hex_digits(last > section->addr ? last : section->addr);

    if (data == NULL)
        return;
    if (width < MIN_ADDRESS_WIDTH)
        width = MIN_ADDRESS_WIDTH;
    printf("Contents of section %s:\n", elf_section_name(elf, section));
    for (uint64_t offset = 0; offset < section->size;
        offset += BYTES_PER_LINE) {
        printf(" %0*" PRIx64 " ", width, section->addr + offset);
        print_line(data, section->size, offset);
    }
}

void print_section_contents(const elf_file_t *elf)
{
    elf_section_t section;

    for (uint32_t i = 0; i < elf->header.shnum; i++)
        if (elf_section(elf, i, &section) && is_dumped(elf, i, &section))
            print_section(elf, &section);
}
