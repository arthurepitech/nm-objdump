/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** process_elf_file
*/

#include "../include/my_nm.h"

int process_elf_file(Elf_File *elf_file)
{
    if (!is_elf_file(elf_file->file_memory)) {
        printf("Le fichier n'est pas un fichier ELF.\n");
        return 84;
    }
    if (elf_file->is_64) {
        return handle_elf_64(elf_file);
    } else {
        return handle_elf_32(elf_file);
    }
}
