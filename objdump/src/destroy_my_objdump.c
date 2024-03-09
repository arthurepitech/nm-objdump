/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** destroy_my_objdump
*/

#include "../include/my_objdump.h"

void destroy_my_objdump(my_objdump_t *objdump)
{
    if (objdump->flags != NULL)
        free(objdump->flags);
    if (objdump->filename != NULL)
        free(objdump->filename);
    if (objdump->file_memory != MAP_FAILED && objdump->file_memory != NULL)
        munmap(objdump->file_memory, objdump->file_stat.st_size);
    if (objdump->fd != -1)
        close(objdump->fd);
    free(objdump);
}
