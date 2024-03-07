/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** init_elf_file
*/

#include "../include/my_nm.h"

static void set_elf_headers_32(Elf_File *elf_file, void *mapped_memory)
{
    elf_file->ehdr32 = (Elf32_Ehdr *)mapped_memory;
    elf_file->shdr32 = (Elf32_Shdr *)((char *)mapped_memory
        + elf_file->ehdr32->e_shoff);
}

static void set_elf_headers_64(Elf_File *elf_file, void *mapped_memory)
{
    elf_file->ehdr64 = (Elf64_Ehdr *)mapped_memory;
    elf_file->shdr64 = (Elf64_Shdr *)((char *)mapped_memory
        + elf_file->ehdr64->e_shoff);
}

static void find_strtab_section_64(Elf_File *elf_file, void *mapped_memory)
{
    Elf64_Shdr *sh_strtab = &elf_file->shdr64[elf_file->ehdr64->e_shstrndx];
    const char *const strtab = (char *)mapped_memory+ sh_strtab->sh_offset;

    for (int i = 0; i < elf_file->ehdr64->e_shnum; ++i) {
        if (strcmp(&strtab[elf_file->shdr64[i].sh_name], ".strtab") == 0) {
            elf_file->strtab = (char *)mapped_memory
                + elf_file->shdr64[i].sh_offset;
            break;
        }
    }
}

static bool set_elf_class(Elf_File *elf_file, void *mapped_memory)
{
    unsigned char *ident = (unsigned char *)mapped_memory;

    if (ident[EI_CLASS] == ELFCLASS64) {
        elf_file->is_64 = true;
        return true;
    } else {
        elf_file->is_64 = false;
        return false;
    }
}

Elf_File *init_elf_file(void *mapped_memory, size_t file_size)
{
    Elf_File *elf_file = malloc(sizeof(Elf_File));

    if (!elf_file)
        return NULL;
    elf_file->file_memory = mapped_memory;
    elf_file->file_size = file_size;
    if (set_elf_class(elf_file, mapped_memory)) {
        set_elf_headers_64(elf_file, mapped_memory);
        find_strtab_section_64(elf_file, mapped_memory);
    } else {
        set_elf_headers_32(elf_file, mapped_memory);
    }
    return elf_file;
}
