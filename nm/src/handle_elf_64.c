/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** handle_elf_64
*/

#include "../include/my_nm.h"

static void extract_symbols_64(Elf_File *elf_file)
{
    Elf64_Sym *symtab = NULL;
    char *strtab = elf_file->strtab;
    int num_symbols = 0;
    Elf64_Shdr *symtab_shdr = NULL;

    for (int i = 0; i < elf_file->ehdr64->e_shnum; i++) {
        if (elf_file->shdr64[i].sh_type == SHT_SYMTAB) {
            symtab_shdr = &elf_file->shdr64[i];
            symtab = (Elf64_Sym *)((char *)elf_file->file_memory
                + symtab_shdr->sh_offset);
            num_symbols = symtab_shdr->sh_size / symtab_shdr->sh_entsize;
        }
        if (elf_file->shdr64[i].sh_type == SHT_STRTAB
            && i != elf_file->ehdr64->e_shstrndx)
            strtab = (char *)elf_file->file_memory
                + elf_file->shdr64[i].sh_offset;
    }
    print_symbols_64(elf_file, num_symbols, symtab, strtab);
}

int handle_elf_64(Elf_File *elf_file)
{
    if (!check_file_integrity_64(elf_file)) {
        fprintf(stderr, "%s file format not recognized\n", elf_file->filename);
        return 0;
    }
    extract_symbols_64(elf_file);
    return 84;
}
