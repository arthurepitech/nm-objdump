/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** destroy_my_objdump
*/

#include "../include/my_objdump.h"

void destroy_my_objdump(my_objdump_t *objdump)
{
    free(objdump->flags);
    free(objdump);
}
