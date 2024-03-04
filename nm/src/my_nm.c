/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** my_nm
*/

#include "../include/my_nm.h"

int my_nm(char *filepath)
{
    int return_value = 0;
    int file = open_file(filepath);
    void *file_memory = NULL;

    if (file == -1)
        return 84;
    file_memory = get_file_memory(file);
    if (file_memory == NULL) {
        close(file);
        return 84;
    }
    return_value = process_elf_file(file_memory);
    munmap(file_memory, (get_file_stat(file).st_size));
    close(file);
    return return_value;
}
