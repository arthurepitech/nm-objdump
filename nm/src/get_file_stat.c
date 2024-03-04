/*
** EPITECH PROJECT, 2024
** nmobjdump
** File description:
** get_file_stat
*/

#include <sys/stat.h>
#include <stdio.h>

struct stat get_file_stat(int file)
{
    struct stat s;

    if (fstat(file, &s) < 0) {
        perror("fstat");
        return s;
    }
    return s;
}
