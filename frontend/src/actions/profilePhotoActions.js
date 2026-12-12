import axios from 'axios'

const getConfig = (userInfo) => ({
    headers: {
        Authorization: `Bearer ${userInfo.token}`,
    },
})

export const getProfilePhoto = async (userInfo) => {
    const { data } = await axios.get(
        '/account/profile-photo/',
        getConfig(userInfo)
    )
    return data
}

export const uploadProfilePhoto = async (userInfo, file) => {
    const formData = new FormData()
    formData.append('profile_photo', file)

    const { data } = await axios.post(
        '/account/profile-photo/',
        formData,
        getConfig(userInfo)
    )
    return data
}

export const deleteProfilePhoto = async (userInfo) => {
    const { data } = await axios.delete(
        '/account/profile-photo/',
        getConfig(userInfo)
    )
    return data
}
