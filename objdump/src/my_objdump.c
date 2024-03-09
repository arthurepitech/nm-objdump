/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** my_objdump
*/

#include "../include/my_objdump.h"

bool check_all_errors(my_objdump_t *objdump)
{
    if (objdump->file_memory == MAP_FAILED) {
        perror("mmap failed");
        close(objdump->fd);
        free(objdump->filename);
        return true;
    }
    if (objdump->file_stat.st_size == 0) {
        perror("fstat failed");
        munmap(objdump->file_memory, objdump->file_stat.st_size);
        close(objdump->fd);
        free(objdump->filename);
        return true;
    }
    if (!is_elf_file(objdump->file_memory)) {
        printf("%s is not a valid ELF file.\n", objdump->filename);
        return true;
    }
    return false;
}

static bool check_flags_to_display(char flag, my_objdump_t *objdump)
{
    switch (flag) {
        case 'f':
            display_file_headers(objdump);
            return true;
        case 's':
            display_section_contents(objdump);
            return true;
        default:
            return false;
    }
}

int my_objdump(char *filename, my_objdump_t *objdump)
{
    objdump->fd = open(filename, O_RDONLY);
    objdump->filename = strdup(filename);
    objdump->file_memory = get_file_memory(objdump->fd);
    objdump->file_stat = get_file_stat(objdump->fd);
    if (objdump->fd == -1) {
        perror("Error opening file");
        free(objdump->filename);
        return true;
    }
    if (check_all_errors(objdump))
        return 84;
    printf("%s:\tfile format elf64-little\n", objdump->filename);
    for (int i = 0; objdump->flags[i] != '\0'; i++) {
        if (!check_flags_to_display(objdump->flags[i], objdump))
            return 84;
    }
    return 0;
}
