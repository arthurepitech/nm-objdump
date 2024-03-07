/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** check_file_integrity_64
*/

#include "../include/my_nm.h"

bool check_file_integrity_64(Elf_File *elf_file)
{
    if (elf_file->ehdr64->e_ident[EI_CLASS] != ELFCLASS64)
        return false;
    if (elf_file->ehdr64->e_ident[EI_DATA] != ELFDATA2LSB)
        return false;
    if (elf_file->ehdr64->e_type != ET_REL
        && elf_file->ehdr64->e_type != ET_EXEC
        && elf_file->ehdr64->e_type != ET_DYN)
        return false;
    return true;
}
