/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** init_my_objdump
*/

#include "../include/my_objdump.h"

my_objdump_t *init_my_objdump(int ac, char **av)
{
    my_objdump_t *objdump = malloc(sizeof(my_objdump_t));

    if (objdump == NULL)
        return NULL;
    objdump->flags = get_flags(ac, av);
    if (objdump->flags == NULL) {
        free(objdump);
        return NULL;
    }
    objdump->fd = 0;
    objdump->filename = NULL;
    objdump->file_memory = NULL;
    objdump->file_stat = (struct stat){0};
    objdump->files_path = get_files_path(ac, av);
    return objdump;
}
