/*
** EPITECH PROJECT, 2024
** nm-objdump
** File description:
** -f: architecture, BFD flags and start address
*/

#include <inttypes.h>
#include "my_objdump.h"

#define HAS_RELOC 0x01
#define EXEC_P 0x02
#define HAS_SYMS 0x10
#define DYNAMIC 0x40
#define D_PAGED 0x100

static const struct {
    uint32_t flag;
    const char *name;
} FLAG_NAMES[] = {
    {HAS_RELOC, "HAS_RELOC"}, {EXEC_P, "EXEC_P"}, {HAS_SYMS, "HAS_SYMS"},
    {DYNAMIC, "DYNAMIC"}, {D_PAGED, "D_PAGED"},
};

/* Relocations against .symtab: a relocatable object, not a loader table. */
static bool has_static_relocations(const elf_file_t *elf,
    const elf_section_t *section)
{
    elf_section_t target;

    return (section->type == SHT_REL || section->type == SHT_RELA)
        && section->info != 0 && elf_section(elf, section->link, &target)
        && target.type == SHT_SYMTAB;
}

static uint32_t file_flags(const elf_file_t *elf)
{
    uint32_t flags = 0;
    elf_section_t section;

    if (elf->header.type == ET_EXEC)
        flags |= EXEC_P;
    if (elf->header.type == ET_DYN)
        flags |= DYNAMIC;
    if (elf->header.phnum > 0)
        flags |= D_PAGED;
    for (uint32_t i = 0; i < elf->header.shnum; i++) {
        if (!elf_section(elf, i, &section))
            continue;
        if (section.type == SHT_SYMTAB || section.type == SHT_DYNSYM)
            flags |= HAS_SYMS;
        if (has_static_relocations(elf, &section))
            flags |= HAS_RELOC;
    }
    return flags;
}

static void print_flag_names(uint32_t flags)
{
    size_t count = sizeof(FLAG_NAMES) / sizeof(FLAG_NAMES[0]);
    const char *separator = "";

    for (size_t i = 0; i < count; i++) {
        if (flags & FLAG_NAMES[i].flag) {
            printf("%s%s", separator, FLAG_NAMES[i].name);
            separator = ", ";
        }
    }
    printf("\n");
}

void print_file_header(const elf_file_t *elf)
{
    uint32_t flags = file_flags(elf);

    printf("architecture: %s, flags 0x%08" PRIx32 ":\n",
        architecture_name(elf), flags);
    print_flag_names(flags);
    printf("start address 0x%0*" PRIx64 "\n\n", elf->is_64 ? 16 : 8,
        elf->header.entry);
}
